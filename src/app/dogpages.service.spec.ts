import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';

import { DogpagesService } from './dogpages.service';
import { FirestorePublicDataService } from './firebase/firestore-public-data.service';

describe('DogpagesService', () => {
  const getDogsForPage = jasmine.createSpy('getDogsForPage');

  beforeEach(() => {
    getDogsForPage.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        { provide: FirestorePublicDataService, useValue: { getDogsForPage } },
      ],
    });
  });

  it('rejects a missing page before reading any dogs', async () => {
    const dogs = TestBed.inject(DogpagesService).getDogsForPage();
    await expectAsync(firstValueFrom(dogs)).toBeRejectedWithError(/page name/);
    expect(getDogsForPage).not.toHaveBeenCalled();
  });

  it('preserves the assigned order for the requested page', async () => {
    const assigned = [{ id: 'second' }, { id: 'first' }];
    getDogsForPage.and.returnValue(of(assigned));
    const dogs = TestBed.inject(DogpagesService).getDogsForPage('girls');
    expect((await firstValueFrom(dogs)).map((dog) => dog.id)).toEqual([
      'second',
      'first',
    ]);
    expect(getDogsForPage).toHaveBeenCalledOnceWith('girls');
  });
});
