import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore/lite';
import { firstValueFrom } from 'rxjs';
import { FirebasePublicClientService } from '../firebase/firebase-public-client.service';
import { FirestorePublicDataService } from '../firebase/firestore-public-data.service';
import { normalizeFirebaseEmulatorUrl } from '../firebase/firebase-web-config';
import { compareLitters, Litter, LitterParent, newLitter } from './litter';

@Injectable({ providedIn: 'root' })
export class LitterReader {
  private readonly db = inject(FirebasePublicClientService).getFirestore();
  private readonly dogs = inject(FirestorePublicDataService);

  async list(): Promise<Litter[]> {
    if (!this.db) throw new Error('Firestore is unavailable.');
    const snapshot = await getDocs(collection(this.db, 'litters'));
    return snapshot.docs
      .map((row) => this.read(row.id, row.data()))
      .sort(compareLitters);
  }

  async get(id: string): Promise<Litter | undefined> {
    if (!this.db) throw new Error('Firestore is unavailable.');
    const row = await getDoc(doc(this.db, 'litters', id));
    return row.exists() ? this.read(id, row.data()) : undefined;
  }

  async detail(id: string): Promise<Litter | undefined> {
    const litter = await this.get(id);
    if (litter) {
      [litter.sire, litter.dam] = await Promise.all(
        [litter.sire, litter.dam].map((parent) => this.resolveParent(parent)),
      );
    }
    return litter;
  }

  private async resolveParent(parent: LitterParent): Promise<LitterParent> {
    if (!parent.id) return parent;
    const dog = await firstValueFrom(this.dogs.getDog(parent.id));
    return {
      id: dog?.id ?? null,
      name: dog?.rname || dog?.cname || parent.name,
    };
  }

  private read(id: string, data: Partial<Litter>): Litter {
    const litter = { ...newLitter(id), ...data, id };
    litter.updates = litter.updates
      .map((update) => ({
        ...update,
        photo: normalizeFirebaseEmulatorUrl(update.photo),
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
    return litter;
  }
}
