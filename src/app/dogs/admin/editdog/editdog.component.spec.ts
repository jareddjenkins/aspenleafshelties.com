import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { NEVER, of } from 'rxjs';

import { DogService } from '../../../dog.service';
import { DogpagesService } from '../../../dogpages.service';
import { FirestoreAdminDataService } from '../../../firebase/firestore-admin-data.service';
import { EditdogComponent } from './editdog.component';

describe('EditdogComponent accomplishments', () => {
  let editor: EditdogComponent;
  let updateDog: jasmine.Spy;

  beforeEach(() => {
    const dog = {
      id: 'example',
      cname: 'Example',
      rname: 'Registered name',
      gender: true,
      sireName: 'Sire',
      sireId: 'father',
      damName: 'Dam',
      damId: 'mother',
      accomplishments: [],
    };
    updateDog = jasmine.createSpy('updateDog').and.returnValue(NEVER);
    TestBed.configureTestingModule({
      imports: [EditdogComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: dog.id }) },
          },
        },
        { provide: DogService, useValue: { getDog: () => of(dog) } },
        { provide: DogpagesService, useValue: { getDogPages: () => of([]) } },
        { provide: FirestoreAdminDataService, useValue: { updateDog } },
      ],
    });
    const fixture = TestBed.createComponent(EditdogComponent);
    editor = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('rejects an empty title and tracks removal of an unsaved entry', () => {
    editor.addAccomplishment();
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.dog.accomplishments[0].title = '   ';
    editor.save();
    expect(updateDog).not.toHaveBeenCalled();
    editor.removeAccomplishment(0);
    expect(editor.hasUnsavedChanges).toBeFalse();
  });

  it('saves multiple entries newest first without dropping parent links', () => {
    editor.addAccomplishment();
    editor.dog.accomplishments[0].title = 'First win';
    editor.addAccomplishment();
    editor.dog.accomplishments[0].title = 'Championship';
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({
        sireId: 'father',
        damId: 'mother',
        accomplishments: [
          { title: 'Championship', date: '', note: '' },
          { title: 'First win', date: '', note: '' },
        ],
      }),
    );
  });

  it('rejects unsafe pedigree links and allows clearing the field', () => {
    editor.dog.pedigreeUrl = 'javascript:alert(1)';
    editor.markUnsavedChanges();
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.save();
    expect(updateDog).not.toHaveBeenCalled();
    editor.dog.pedigreeUrl = '';
    editor.markUnsavedChanges();
    expect(editor.hasUnsavedChanges).toBeFalse();
  });

  it('clears only the link for a renamed parent', () => {
    editor.dog.sireName = 'Another sire';
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ sireId: null, damId: 'mother' }),
    );
  });
});
