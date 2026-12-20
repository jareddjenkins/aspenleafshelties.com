import { Injectable, inject } from '@angular/core';
import {
  collection,
  doc,
  getDocFromServer,
  runTransaction,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { FirebaseAdminClientService } from '../../../firebase/firebase-admin-client.service';
import { Litter, LitterUpdate } from '../../../litters/litter';

@Injectable()
export class LitterWriter {
  private readonly client = inject(FirebaseAdminClientService);

  newId(): string {
    return doc(collection(this.client.getFirestore()!, 'litters')).id;
  }

  async save(
    litter: Litter,
    files: ReadonlyMap<LitterUpdate, File>,
  ): Promise<void> {
    const db = this.client.getFirestore()!;
    const { id, revision, ...fields } = litter;
    const document = doc(db, 'litters', id);
    const uploaded: string[] = [];
    const updates: LitterUpdate[] = [];
    let obsolete: string[] = [];
    let commitAttempted = false;
    try {
      for (const entry of litter.updates) {
        const file = files.get(entry);
        if (!file) {
          updates.push({ ...entry });
          continue;
        }
        const path = `litters/${litter.id}/${this.newId()}.webp`;
        const image = ref(this.client.getStorage()!, path);
        await uploadBytes(image, await this.preparePhoto(file), {
          contentType: 'image/webp',
        });
        uploaded.push(path);
        updates.push({
          ...entry,
          photo: await getDownloadURL(image),
          photoPath: path,
        });
      }
      await runTransaction(db, async (tx) => {
        const previous = await tx.get(document);
        if ((previous.data()?.['revision'] ?? 0) !== revision) {
          throw new Error(
            'This litter changed in another editor. Reload it before saving.',
          );
        }
        const savedUpdates: LitterUpdate[] = previous.data()?.['updates'] ?? [];
        const keep = new Set(updates.map((update) => update.photoPath));
        obsolete = savedUpdates
          .map((update) => update.photoPath)
          .filter(
            (path) => path?.startsWith(`litters/${id}/`) && !keep.has(path),
          );
        commitAttempted = true;
        tx.set(document, {
          ...fields,
          title: fields.title.trim(),
          sire: { ...fields.sire, name: fields.sire.name.trim() },
          dam: { ...fields.dam, name: fields.dam.name.trim() },
          updates,
          revision: revision + 1,
        });
      });
    } catch (error) {
      // If the commit acknowledgement was lost, keep any photo now in the record.
      if (commitAttempted && uploaded.length) {
        const saved = await getDocFromServer(document).catch(() => null);
        if (saved) {
          const entries: LitterUpdate[] = saved.data()?.['updates'] ?? [];
          const used = new Set(entries.map((entry) => entry.photoPath));
          await this.removePhotos(uploaded.filter((path) => !used.has(path)));
        }
      } else {
        await this.removePhotos(uploaded);
      }
      throw error;
    }
    await this.removePhotos(obsolete);
  }

  private async removePhotos(paths: string[]) {
    await Promise.allSettled(
      paths.map((path) => deleteObject(ref(this.client.getStorage()!, path))),
    );
  }

  private async preparePhoto(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare this photo.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (image) =>
            image
              ? resolve(image)
              : reject(new Error('Could not prepare this photo.')),
          'image/webp',
          0.86,
        ),
      );
    } finally {
      bitmap.close();
    }
  }
}
