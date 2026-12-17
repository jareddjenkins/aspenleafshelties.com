import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

import { Dog } from './dogs/model/dog';
import { MessageService } from './message.service';
import { FirestorePublicDataService } from './firebase/firestore-public-data.service';

@Injectable({
  providedIn: 'root',
})
export class DogService {
  private readonly messageService = inject(MessageService);
  private readonly firestorePublicDataService = inject(
    FirestorePublicDataService,
  );

  private log(message: string) {
    this.messageService.add(`DogService: ${message}`);
  }

  getDogs(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogs().pipe(
      tap(() => this.log('fetched dogs from Firestore')),
      catchError(this.handleReadError('getDogs', [])),
    );
  }

  getMaleDogs(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsByGender(1).pipe(
      tap(() => this.log('fetched male dogs from Firestore')),
      catchError(this.handleReadError('getMaleDogs', [])),
    );
  }

  getFemaleDogs(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsByGender(0).pipe(
      tap(() => this.log('fetched female dogs from Firestore')),
      catchError(this.handleReadError('getFemaleDogs', [])),
    );
  }

  getDog(id: string): Observable<Dog> {
    return this.firestorePublicDataService.getDog(id).pipe(
      tap(() => this.log(`fetched dog id=${id} from Firestore`)),
      catchError(this.handleReadError<Dog>(`getDog id=${id}`)),
    );
  }

  getShowPuppiesPage(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsForPage('showavailable').pipe(
      tap(() => this.log('fetched show puppies from Firestore')),
      catchError(this.handleReadError('getShowPuppiesPage', [])),
    );
  }

  getCompanionPuppiesPage(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsForPage('available').pipe(
      tap(() => this.log('fetched companion puppies from Firestore')),
      catchError(this.handleReadError('getCompanionPuppiesPage', [])),
    );
  }

  getAdultsAvailablePage(): Observable<Dog[]> {
    return this.firestorePublicDataService
      .getDogsForPage('adultavailable')
      .pipe(
        tap(() => this.log('fetched available adults from Firestore')),
        catchError(this.handleReadError('getAdultsAvailablePage', [])),
      );
  }

  getAvailablePage(): Observable<Dog[]> {
    return this.getCompanionPuppiesPage();
  }

  getBoysPage(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsForPage('boys').pipe(
      tap(() => this.log('fetched boys from Firestore')),
      catchError(this.handleReadError('getBoysPage', [])),
    );
  }

  getGirlsPage(): Observable<Dog[]> {
    return this.firestorePublicDataService.getDogsForPage('girls').pipe(
      tap(() => this.log('fetched girls from Firestore')),
      catchError(this.handleReadError('getGirlsPage', [])),
    );
  }
  private handleReadError<T>(operation = 'operation', result?: T) {
    return (error: unknown): Observable<T> => {
      console.error(error);
      this.log(
        `${operation} failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return of(result as T);
    };
  }
}
