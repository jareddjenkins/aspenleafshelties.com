import { By } from '@angular/platform-browser';
import { PedigreeEditorComponent } from './pedigree-editor.component';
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

describe('EditdogComponent', () => {
  let pedigree: PedigreeEditorComponent;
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
    pedigree = fixture.debugElement.query(
      By.directive(PedigreeEditorComponent),
    ).componentInstance;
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
      null,
    );
  });

  it('clears only the link for a renamed parent', () => {
    pedigree.update('s', 'Another sire');
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ sireId: null, damId: 'mother' }),
      null,
    );
  });

  it('keeps a partial branch without requiring another dog record', () => {
    pedigree.update('ddss', 'Great-great-grandsire');
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({
        ancestors: [
          { position: 'ddss', name: 'Great-great-grandsire', dogId: null },
        ],
      }),
      null,
    );
  });

  it('unlinks a profile when its name is replaced and tracks removal', () => {
    pedigree.update('dd', { ...editor.dog, id: 'ancestor' });
    expect(editor.dog.ancestors[0].dogId).toBe('ancestor');
    pedigree.update('dd', 'Another name');
    expect(editor.dog.ancestors[0].dogId).toBeNull();
    pedigree.update('dd', '');
    expect(editor.hasUnsavedChanges).toBeFalse();
  });

  it('blocks an unsafe pedigree address before saving', () => {
    editor.dog.pedigreeUrl = 'javascript:alert(1)';
    editor.save();
    expect(updateDog).not.toHaveBeenCalled();
    expect(editor.formStatusMessage).toContain('pedigree');
  });
});
