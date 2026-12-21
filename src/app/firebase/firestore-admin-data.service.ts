import { Injectable, inject } from '@angular/core';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  runTransaction,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { from, Observable } from 'rxjs';

import { getDogPhotos } from '../dogs/shared/dog-image';
import { Dog, DogPhoto } from '../dogs/model/dog';
import { DogPageDocument, PageAssignment } from '../pages';
import { FirebaseAdminClientService } from './firebase-admin-client.service';
import { normalizeFirebaseEmulatorUrl } from './firebase-web-config';

type FirestoreDogPayloadValue =
  | Dog['accomplishments']
  | NonNullable<Dog['pedigree']>
  | string
  | number
  | Date
  | 'reserved'
  | 'sold'
  | null
  | ReturnType<typeof serverTimestamp>
  | ReturnType<typeof deleteField>;

type FirestoreDogPayload = Record<string, FirestoreDogPayloadValue>;

@Injectable()
export class FirestoreAdminDataService {
  private readonly firebaseAdminClientService = inject(
    FirebaseAdminClientService,
  );

  newDogId(): string {
    return doc(collection(this.requireFirestore(), 'dogs')).id;
  }

  async saveDog(
    dog: Dog,
    pageChanges: ReadonlyMap<string, boolean>,
  ): Promise<void> {
    this.validateDogForSave(dog);
    const db = this.requireFirestore();
    const dogRef = doc(db, 'dogs', dog.id);

    const pagesToCheck = Array.from(pageChanges.keys(), (slug) =>
      doc(db, 'pages', slug),
    );
    await runTransaction(db, async (tx) => {
      const [profile, ...pages] = await Promise.all(
        [dogRef, ...pagesToCheck].map((ref) => tx.get(ref)),
      );
      tx.set(
        dogRef,
        this.toDogPayload(dog, {
          includeCreatedAt: !profile.exists(),
          removeMissingFields: profile.exists(),
        }),
        { merge: true },
      );

      for (const page of pages) {
        const data = page.data();
        const ids: string[] = data?.['dogIds'] ?? [];
        const selected = pageChanges.get(page.id) === true;
        if (selected === ids.includes(dog.id)) continue;

        tx.set(
          page.ref,
          {
            ...(data
              ? {}
              : {
                  slug: page.id,
                  displayName: page.id,
                  legacyPageName: page.id,
                }),
            dogIds: selected ? arrayUnion(dog.id) : arrayRemove(dog.id),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }
    });
  }

  async uploadDogImage(
    id: string,
    images: { card: Blob; detail: Blob },
  ): Promise<DogPhoto[]> {
    const storage = this.requireStorage();
    const photoId = doc(collection(this.requireFirestore(), 'dogs')).id;
    const prefix = `dogs/${id}/photos/${photoId}`;
    const cardRef = ref(storage, `${prefix}/card.webp`);
    const detailRef = ref(storage, `${prefix}/detail.webp`);
    const metadata = {
      contentType: 'image/webp',
      cacheControl: 'public,max-age=31536000,immutable',
    };
    try {
      // Wait for both writes before cleaning up a partially uploaded pair.
      const uploads = await Promise.allSettled([
        uploadBytes(cardRef, images.card, metadata),
        uploadBytes(detailRef, images.detail, metadata),
      ]);
      for (const upload of uploads) {
        if (upload.status === 'rejected') throw upload.reason;
      }
      const [cardUrl, detailUrl] = await Promise.all([
        getDownloadURL(cardRef),
        getDownloadURL(detailRef),
      ]);
      const photo: DogPhoto = {
        id: photoId,
        cardUrl: normalizeFirebaseEmulatorUrl(cardUrl),
        detailUrl: normalizeFirebaseEmulatorUrl(detailUrl),
        cardPath: cardRef.fullPath,
        detailPath: detailRef.fullPath,
        comment: '',
      };
      return await this.updatePhotos(id, (photos) => [...photos, photo]);
    } catch (error) {
      await Promise.allSettled([
        deleteObject(cardRef),
        deleteObject(detailRef),
      ]);
      throw error;
    }
  }

  savePhotoComment(
    id: string,
    photoId: string,
    comment: string,
  ): Promise<DogPhoto[]> {
    return this.updatePhotos(id, (photos) => {
      if (!photos.some((photo) => photo.id === photoId)) {
        throw new Error('This photo is no longer available.');
      }
      return photos.map((photo) =>
        photo.id === photoId ? { ...photo, comment: comment.trim() } : photo,
      );
    });
  }

  async removePhoto(
    id: string,
    photo: DogPhoto,
  ): Promise<{ photos: DogPhoto[]; cleanupIncomplete: boolean }> {
    const photos = await this.updatePhotos(id, (current) =>
      current.filter((item) => item.id !== photo.id),
    );

    // Only clean up this dog's files after the public gallery change commits.
    const keep = new Set(photos.flatMap((item) => this.photoPaths(item)));
    const paths = this.photoPaths(photo).filter(
      (path) => path.startsWith(`dogs/${id}/`) && !keep.has(path),
    );
    const deleted = await Promise.allSettled(
      [...new Set(paths)].map(async (path) =>
        deleteObject(ref(this.requireStorage(), path)),
      ),
    );
    const cleanupIncomplete = deleted.some(
      (result) =>
        result.status === 'rejected' &&
        !this.isStorageObjectMissingError(result.reason),
    );
    return { photos, cleanupIncomplete };
  }

  private photoPaths(photo: DogPhoto): string[] {
    return [
      photo.cardPath,
      photo.detailPath,
      this.extractStoragePathFromUrl(photo.cardUrl),
      this.extractStoragePathFromUrl(photo.detailUrl),
    ].filter((path): path is string => !!path);
  }

  setDefaultPhoto(id: string, photoId: string): Promise<DogPhoto[]> {
    return this.updatePhotos(id, (photos) => {
      const selected = photos.find((photo) => photo.id === photoId);
      if (!selected) throw new Error('This photo is no longer available.');
      return [selected, ...photos.filter((photo) => photo.id !== photoId)];
    });
  }

  putPagesByPage(
    pageName: string,
    updatedPages: PageAssignment[],
  ): Observable<void> {
    return from(this.savePage(pageName, updatedPages));
  }

  deleteFromPagesById(pageName: string, id: string): Observable<void> {
    return from(this.removeDogFromPage(pageName, id));
  }

  deleteDog(id: string): Observable<void> {
    return from(this.removeDog(id));
  }

  private async updatePhotos(
    id: string,
    change: (photos: DogPhoto[]) => DogPhoto[],
  ): Promise<DogPhoto[]> {
    const firestore = this.requireFirestore();
    const dogRef = doc(firestore, 'dogs', id);
    return runTransaction(firestore, async (transaction) => {
      const snapshot = await transaction.get(dogRef);
      if (!snapshot.exists())
        throw new Error('This dog is no longer available.');
      const photos = change(getDogPhotos(snapshot.data()));
      const first = photos[0];
      transaction.update(dogRef, {
        photos,
        profileImageUrl: first?.detailUrl ?? deleteField(),
        profileCardImageUrl: first?.cardUrl ?? deleteField(),
        profileDetailImageUrl: first?.detailUrl ?? deleteField(),
        profileCardImagePath: first?.cardPath ?? deleteField(),
        profileDetailImagePath: first?.detailPath ?? deleteField(),
        updatedAt: serverTimestamp(),
      });
      return photos;
    });
  }

  private async savePage(
    pageName: string,
    updatedPages: PageAssignment[],
  ): Promise<void> {
    const firestore = this.requireFirestore();
    const slug = this.slugifyPageName(pageName);
    const pageRef = doc(firestore, 'pages', slug);
    const pageDocument: DogPageDocument = {
      slug,
      displayName: pageName,
      legacyPageName: pageName,
      dogIds: updatedPages
        .slice()
        .sort((a, b) => a.sortId - b.sortId)
        .map((page) => page.dogId),
    };

    await setDoc(
      pageRef,
      {
        ...pageDocument,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }

  private async removeDogFromPage(pageName: string, id: string): Promise<void> {
    const firestore = this.requireFirestore();
    const slug = this.slugifyPageName(pageName);
    const pageRef = doc(firestore, 'pages', slug);
    const pageSnapshot = await getDoc(pageRef);

    if (!pageSnapshot.exists()) {
      return;
    }

    const data = pageSnapshot.data() as {
      dogIds?: string[];
      displayName?: string;
      legacyPageName?: string;
    };
    const dogIds = (data.dogIds ?? []).filter((dogId) => dogId !== id);

    await setDoc(
      pageRef,
      {
        slug,
        displayName: data.displayName ?? pageName,
        legacyPageName: data.legacyPageName ?? pageName,
        dogIds,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }

  private async removeDog(id: string): Promise<void> {
    const firestore = this.requireFirestore();
    const storage = this.requireStorage();
    const pageSnapshots = await getDocs(collection(firestore, 'pages'));
    const blockingPages = pageSnapshots.docs
      .filter((snapshot) => {
        const data = snapshot.data() as { dogIds?: string[] };
        return (data.dogIds ?? []).includes(id);
      })
      .map((snapshot) => snapshot.id);

    if (blockingPages.length > 0) {
      throw new Error(
        `This dog cannot be deleted because it is still on these pages: ${blockingPages.join(', ')}.`,
      );
    }

    const dogSnapshot = await getDoc(doc(firestore, 'dogs', id));
    if (dogSnapshot.exists()) {
      const dogData = dogSnapshot.data() as Partial<Dog>;
      const imagePaths = [
        ...(dogData.photos ?? []).flatMap((photo) => this.photoPaths(photo)),
        dogData.profileCardImagePath,
        dogData.profileDetailImagePath,
        this.extractStoragePathFromUrl(dogData.profileCardImageUrl),
        this.extractStoragePathFromUrl(dogData.profileDetailImageUrl),
        this.extractStoragePathFromUrl(dogData.profileImageUrl),
      ].filter((path): path is string => Boolean(path));

      const uniqueImagePaths = [...new Set(imagePaths)];
      await Promise.all(
        uniqueImagePaths.map(async (path) => {
          try {
            await deleteObject(ref(storage, path));
          } catch (error) {
            if (!this.isStorageObjectMissingError(error)) {
              throw error;
            }
          }
        }),
      );
    }

    await deleteDoc(doc(firestore, 'dogs', id));
  }

  private toDogPayload(
    dog: Dog,
    options: { includeCreatedAt?: boolean; removeMissingFields?: boolean } = {},
  ): FirestoreDogPayload {
    const { includeCreatedAt = false, removeMissingFields = false } = options;
    // Gallery actions own the photo fields. Saving an open profile form must
    // preserve photos and default changes made by another editor.
    const payload: FirestoreDogPayload = {
      rname: this.normalizeRequiredText(dog.rname),
      cname: this.normalizeRequiredText(dog.cname),
      gender: dog.gender ? 1 : 0,
      accomplishments: dog.accomplishments.map(({ title, date, note }) => ({
        title: title.trim(),
        date: date.trim(),
        note: note.trim(),
      })),
      updatedAt: serverTimestamp(),
    };

    if (dog.pedigree?.length) {
      payload['pedigree'] = dog.pedigree;
    } else if (removeMissingFields && dog.pedigree) {
      payload['pedigree'] = deleteField();
    }

    this.setOptionalTextField(
      payload,
      'comments',
      dog.comments,
      removeMissingFields,
    );
    this.setOptionalTextField(
      payload,
      'ofaUrl',
      dog.ofaUrl,
      removeMissingFields,
    );
    this.setOptionalDateField(payload, 'dob', dog.dob, removeMissingFields);
    this.setOptionalStringField(
      payload,
      'sireId',
      dog.sireId,
      removeMissingFields,
    );
    this.setOptionalTextField(
      payload,
      'sireName',
      dog.sireName,
      removeMissingFields,
    );
    this.setOptionalStringField(
      payload,
      'damId',
      dog.damId,
      removeMissingFields,
    );
    this.setOptionalTextField(
      payload,
      'damName',
      dog.damName,
      removeMissingFields,
    );
    this.setOptionalNumberField(
      payload,
      'price',
      dog.price,
      removeMissingFields,
    );
    this.setOptionalStatusField(
      payload,
      'status',
      dog.status,
      removeMissingFields,
    );

    if (includeCreatedAt) {
      payload['createdAt'] = serverTimestamp();
    }

    return payload;
  }

  private normalizeRequiredText(value: string | null | undefined): string {
    return typeof value === 'string' ? value.trim() : '';
  }

  private validateDogForSave(dog: Dog): void {
    if (!this.normalizeRequiredText(dog.rname)) {
      throw new Error('Registered name is required.');
    }

    if (!this.normalizeRequiredText(dog.cname)) {
      throw new Error('Call name is required.');
    }

    if (dog.gender !== true && dog.gender !== false) {
      throw new Error('Gender is required.');
    }
  }

  private normalizeOptionalText(
    value: string | null | undefined,
  ): string | null {
    const normalizedValue = this.normalizeRequiredText(value);
    return normalizedValue || null;
  }

  private normalizeDate(value: Date | string | null | undefined): Date | null {
    if (!value) {
      return null;
    }

    const date = value instanceof Date ? new Date(value) : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private setOptionalTextField(
    payload: FirestoreDogPayload,
    field: string,
    value: string | null | undefined,
    removeMissingFields: boolean,
  ) {
    const normalizedValue = this.normalizeOptionalText(value);
    this.setOptionalField(payload, field, normalizedValue, removeMissingFields);
  }

  private setOptionalStringField(
    payload: FirestoreDogPayload,
    field: string,
    value: string | null | undefined,
    removeMissingFields: boolean,
  ) {
    const normalizedValue = value ?? null;
    this.setOptionalField(payload, field, normalizedValue, removeMissingFields);
  }

  private setOptionalDateField(
    payload: FirestoreDogPayload,
    field: string,
    value: Date | string | null | undefined,
    removeMissingFields: boolean,
  ) {
    const normalizedValue = this.normalizeDate(value);
    this.setOptionalField(payload, field, normalizedValue, removeMissingFields);
  }

  private setOptionalNumberField(
    payload: FirestoreDogPayload,
    field: string,
    value: number | null | undefined,
    removeMissingFields: boolean,
  ) {
    const normalizedValue =
      typeof value === 'number' && Number.isFinite(value) ? value : null;
    this.setOptionalField(payload, field, normalizedValue, removeMissingFields);
  }

  private setOptionalStatusField(
    payload: FirestoreDogPayload,
    field: string,
    value: 'reserved' | 'sold' | null | undefined,
    removeMissingFields: boolean,
  ) {
    const normalizedValue =
      value === 'reserved' || value === 'sold' ? value : null;
    this.setOptionalField(payload, field, normalizedValue, removeMissingFields);
  }

  private setOptionalField(
    payload: FirestoreDogPayload,
    field: string,
    value: string | number | Date | 'reserved' | 'sold' | null,
    removeMissingFields: boolean,
  ) {
    if (value === null) {
      if (removeMissingFields) {
        payload[field] = deleteField();
      }
      return;
    }

    payload[field] = value;
  }

  private requireFirestore() {
    const firestore = this.firebaseAdminClientService.getFirestore();
    if (!firestore) {
      throw new Error('Firebase Firestore is not configured.');
    }

    return firestore;
  }

  private requireStorage() {
    const storage = this.firebaseAdminClientService.getStorage();
    if (!storage) {
      throw new Error('Firebase Storage is not configured.');
    }

    return storage;
  }

  private slugifyPageName(value: string): string {
    return value.trim().toLowerCase();
  }

  private extractStoragePathFromUrl(
    urlValue: string | null | undefined,
  ): string | null {
    if (!urlValue) {
      return null;
    }

    try {
      const url = new URL(urlValue);
      if (url.hostname !== 'firebasestorage.googleapis.com') {
        return null;
      }

      const pathMatch = url.pathname.match(/^\/v0\/b\/[^/]+\/o\/(.+)$/);
      if (!pathMatch) {
        return null;
      }

      return decodeURIComponent(pathMatch[1]);
    } catch {
      return null;
    }
  }

  private isStorageObjectMissingError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'storage/object-not-found'
    );
  }
}
