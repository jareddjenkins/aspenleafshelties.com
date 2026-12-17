import { TestBed } from '@angular/core/testing';
import { firstValueFrom, throwError } from 'rxjs';

import { DogService } from './dog.service';
import { FirestorePublicDataService } from './firebase/firestore-public-data.service';
import { MessageService } from './message.service';

describe('DogService', () => {
  it('returns an empty list and reports a failed dog lookup', async () => {
    const failure = new Error('Offline');
    spyOn(console, 'error');
    TestBed.configureTestingModule({
      providers: [
        {
          provide: FirestorePublicDataService,
          useValue: { getDogs: () => throwError(() => failure) },
        },
      ],
    });

    expect(await firstValueFrom(TestBed.inject(DogService).getDogs())).toEqual(
      [],
    );
    expect(TestBed.inject(MessageService).messages).toContain(
      'DogService: getDogs failed: Offline',
    );
  });
});
