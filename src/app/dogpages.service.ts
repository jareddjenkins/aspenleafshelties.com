import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { PageAssignment } from './pages';
import { Dog } from './dogs/model/dog';
import { FirestorePublicDataService } from './firebase/firestore-public-data.service';

@Injectable({
  providedIn: 'root',
})
export class DogpagesService {
  private readonly firestorePublicDataService = inject(
    FirestorePublicDataService,
  );

  getDogPages(page?: string): Observable<PageAssignment[]> {
    return this.firestorePublicDataService.getDogPages(page);
  }

  getDogsForPage(page?: string): Observable<Dog[]> {
    if (!page) {
      return throwError(
        () => new Error('getDogsForPage requires a page name.'),
      );
    }

    return this.firestorePublicDataService.getDogsForPage(page);
  }
}
