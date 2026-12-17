import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { DogService } from '../../../dog.service';
import { DogpagesService } from '../../../dogpages.service';
import { ListdogsComponent } from './listdogs.component';

describe('Admin dog ordering', () => {
  it('starts newest first and preserves sorting when clearing filters', async () => {
    const dogs = [
      { rname: 'Alpha' },
      { rname: 'Bravo', createdAt: new Date(1000) },
      { rname: 'Zulu', createdAt: new Date(2000) },
    ];
    TestBed.configureTestingModule({
      imports: [ListdogsComponent],
      providers: [
        { provide: DogService, useValue: { getDogs: () => of(dogs) } },
        { provide: DogpagesService, useValue: { getDogPages: () => of([]) } },
      ],
    });
    const list = TestBed.createComponent(ListdogsComponent).componentInstance;
    list.ngOnInit();
    const names = async () =>
      (await firstValueFrom(list.filteredDogs)).map((dog) => dog.rname);

    expect(await names()).toEqual(['Zulu', 'Bravo', 'Alpha']);
    list.onSortDirectionChange('asc');
    expect(await names()).toEqual(['Bravo', 'Zulu', 'Alpha']);
    list.onSortFieldChange('rname');
    expect(await names()).toEqual(['Alpha', 'Bravo', 'Zulu']);
    list.onQueryChange('Alpha');
    list.onPageFilterChange('Boys', true);
    expect(await names()).toEqual([]);
    list.clearRestrictions();
    expect(await names()).toEqual(['Alpha']);
    list.onStatusFilterChange('sold', true);
    list.onGenderFilterChange('male', true);
    list.clearRestrictions();
    expect(list.filterCount).toBe(0);
    expect(await names()).toEqual(['Alpha']);
    list.clearQuery();
    expect(await names()).toEqual(['Alpha', 'Bravo', 'Zulu']);
  });
});
