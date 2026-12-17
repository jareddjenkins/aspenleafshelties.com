import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DogService } from '../../../dog.service';
import { DogpagesService } from '../../../dogpages.service';
import { FirestoreAdminDataService } from '../../../firebase/firestore-admin-data.service';
import { DOG_PAGES } from '../dog-pages';
import { EditpagesComponent } from './editpages.component';

describe('Admin page assignments', () => {
  it('renders every page and saves edits only to its own list', () => {
    const dog = {
      id: 'one',
      cname: 'Example',
      rname: 'Test dog',
      gender: true,
    };
    const save = jasmine
      .createSpy('putPagesByPage')
      .and.returnValue(of(undefined));
    TestBed.configureTestingModule({
      imports: [EditpagesComponent],
      providers: [
        provideRouter([]),
        { provide: DogService, useValue: { getDogs: () => of([dog]) } },
        {
          provide: DogpagesService,
          useValue: {
            getDogPages: () =>
              of([{ dogId: dog.id, pageName: 'Boys', sortId: 0 }]),
          },
        },
        {
          provide: FirestoreAdminDataService,
          useValue: { putPagesByPage: save },
        },
      ],
    });
    const fixture = TestBed.createComponent(EditpagesComponent);
    fixture.detectChanges();
    const editor = fixture.componentInstance;
    expect(fixture.nativeElement.querySelectorAll('h2').length).toBe(
      DOG_PAGES.length,
    );
    expect(editor.filteredDogs('girls')).toEqual([]);
    editor.dogSearch['adultavailable'] = dog.rname;
    editor.addnewdog('adultavailable');
    expect(save).toHaveBeenCalledWith('adultavailable', [
      jasmine.objectContaining({ dogId: dog.id }),
    ]);
    editor.removedog('adultavailable', editor.pages['adultavailable'], 0);
    expect(save).toHaveBeenCalledWith('adultavailable', []);
    expect(editor.pages['boys'][0].dogId).toBe(dog.id);
  });
});
