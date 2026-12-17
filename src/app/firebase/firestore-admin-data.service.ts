import { Injectable, inject } from '@angular/core';
import {
  collection,
  deleteField,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { from, Observable } from 'rxjs';

import { Dog } from '../dogs/model/dog';
import { cleanAncestors, pedigreeLink } from '../dogs/model/pedigree';
import { DogPageDocument, PageAssignment } from '../pages';
import { FirebaseAdminClientService } from './firebase-admin-client.service';
import { normalizeFirebaseEmulatorUrl } from './firebase-web-config';

type FirestoreDogPayloadValue =
  | Dog['ancestors']
  | Dog['accomplishments']
  | string
  | number
  | Date
  | 'reserved'
  | 'sold'
  | null
  | ReturnType<typeof serverTimestamp>
  | ReturnType<typeof deleteField>;

type FirestoreDogPayload = Record<string, FirestoreDogPayloadValue>;

type UploadedDogImages = {
  cardUrl: string;
  detailUrl: string;
  cardPath: string;
  detailPath: string;
};

@Injectable()
export class FirestoreAdminDataService {
  private readonly firebaseAdminClientService = inject(
    FirebaseAdminClientService,
  );

  addDog(dog: Dog, image?: File | null): Observable<Dog> {
    return from(this.saveDog(dog, true, image));
  }

  updateDog(dog: Dog, image?: File | null): Observable<Dog> {
    return from(this.saveDog(dog, false, image));
  }

  uploadDogImage(
    id: string,
    images: { card: Blob; detail: Blob },
  ): Observable<UploadedDogImages> {
    return from(this.uploadProfileImage(id, images));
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

  private async saveDog(
    dog: Dog,
    create: boolean,
    image?: File | null,
  ): Promise<Dog> {
    const firestore = this.requireFirestore();
    const dogs = collection(firestore, 'dogs');
    const dogRef = create ? doc(dogs) : doc(dogs, dog.id);
    const next = {
      ...dog,
      id: dogRef.id,
      ancestors: cleanAncestors(dog.ancestors),
      pedigreeUrl: pedigreeLink(dog.pedigreeUrl),
    };
    this.validateDogForSave(next);

    const previousPath = dog.pedigreeImagePath;
    let uploadedPath = '';
    try {
      if (image) {
        const file = ref(
          this.requireStorage(),
          `dogs/${next.id}/pedigree/${doc(dogs).id}`,
        );
        await uploadBytes(file, image, { contentType: image.type });
        uploadedPath = file.fullPath;
        next.pedigreeImagePath = uploadedPath;
        next.pedigreeImageUrl = await getDownloadURL(file);
      } else if (!next.pedigreeImageUrl) {
        next.pedigreeImagePath = '';
      }

      await setDoc(
        dogRef,
        this.toDogPayload(next, {
          includeCreatedAt: create,
          removeMissingFields: !create,
        }),
        { merge: !create },
      );
    } catch (error) {
      if (uploadedPath) await this.discardPedigreeImage(uploadedPath);
      throw error;
    }

    if (
      previousPath?.startsWith(`dogs/${next.id}/pedigree/`) &&
      previousPath !== next.pedigreeImagePath
    ) {
      await this.discardPedigreeImage(previousPath);
    }
    return next;
  }

  private async discardPedigreeImage(path: string) {
    try {
      await deleteObject(ref(this.requireStorage(), path));
    } catch (error) {
      if (!this.isStorageObjectMissingError(error)) {
        console.warn('Unable to remove unused pedigree image.', error);
      }
    }
  }

  private async uploadProfileImage(
    id: string,
    images: { card: Blob; detail: Blob },
  ): Promise<UploadedDogImages> {
    const storage = this.requireStorage();
    const firestore = this.requireFirestore();
    const cardPath = `dogs/${id}/card.webp`;
    const detailPath = `dogs/${id}/detail.webp`;
    const cardRef = ref(storage, cardPath);
    const detailRef = ref(storage, detailPath);

    await Promise.all([
      uploadBytes(cardRef, images.card, {
        contentType: images.card.type || 'image/webp',
        cacheControl: 'public,max-age=31536000,immutable',
      }),
      uploadBytes(detailRef, images.detail, {
        contentType: images.detail.type || 'image/webp',
        cacheControl: 'public,max-age=31536000,immutable',
      }),
    ]);

    const [cardUrl, detailUrl] = await Promise.all([
      getDownloadURL(cardRef),
      getDownloadURL(detailRef),
    ]);
    const normalizedCardUrl = normalizeFirebaseEmulatorUrl(cardUrl);
    const normalizedDetailUrl = normalizeFirebaseEmulatorUrl(detailUrl);
    await updateDoc(doc(firestore, 'dogs', id), {
      profileImageUrl: normalizedDetailUrl,
      profileCardImageUrl: normalizedCardUrl,
      profileDetailImageUrl: normalizedDetailUrl,
      profileCardImagePath: cardPath,
      profileDetailImagePath: detailPath,
      updatedAt: serverTimestamp(),
    });

    return {
      cardUrl: normalizedCardUrl,
      detailUrl: normalizedDetailUrl,
      cardPath,
      detailPath,
    };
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
        dogData.pedigreeImagePath,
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

    if (dog.ancestors?.length) {
      payload['ancestors'] = dog.ancestors;
    } else if (removeMissingFields) {
      payload['ancestors'] = deleteField();
    }
    for (const field of [
      'pedigreeUrl',
      'pedigreeImageUrl',
      'pedigreeImagePath',
    ] as const) {
      this.setOptionalTextField(
        payload,
        field,
        dog[field],
        removeMissingFields,
      );
    }

    this.setOptionalTextField(
      payload,
      'comments',
      dog.comments,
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
    this.setOptionalTextField(
      payload,
      'profileImageUrl',
      dog.profileImageUrl,
      removeMissingFields,
    );
    this.setOptionalTextField(
      payload,
      'profileCardImageUrl',
      dog.profileCardImageUrl,
      removeMissingFields,
    );
    this.setOptionalTextField(
      payload,
      'profileDetailImageUrl',
      dog.profileDetailImageUrl,
      removeMissingFields,
    );
    this.setOptionalStringField(
      payload,
      'profileCardImagePath',
      dog.profileCardImagePath,
      removeMissingFields,
    );
    this.setOptionalStringField(
      payload,
      'profileDetailImagePath',
      dog.profileDetailImagePath,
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
