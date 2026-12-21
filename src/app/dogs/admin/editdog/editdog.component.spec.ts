import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { NEVER, of } from 'rxjs';

import { DogService } from '../../../dog.service';
import { DogpagesService } from '../../../dogpages.service';
import { FirestoreAdminDataService } from '../../../firebase/firestore-admin-data.service';
import { PedigreeImportService } from '../../../firebase/pedigree-import.service';
import { EditdogComponent } from './editdog.component';

describe('EditdogComponent', () => {
  let editor: EditdogComponent;
  let fixture: ComponentFixture<EditdogComponent>;
  let parse: jasmine.Spy;
  let updateDog: jasmine.Spy;
  let savePhotoComment: jasmine.Spy;
  let setDefaultPhoto: jasmine.Spy;
  let removePhoto: jasmine.Spy;

  beforeEach(() => {
    const dog = {
      id: 'example',
      profileImageUrl: 'original.jpg',
      cname: 'Example',
      rname: 'Registered name',
      gender: true,
      ofaUrl: 'https://ofa.org/advanced-search/?appnum=1',
      sireName: 'Sire',
      sireId: 'father',
      damName: 'Dam',
      damId: 'mother',
      accomplishments: [],
    };
    savePhotoComment = jasmine.createSpy('savePhotoComment');
    setDefaultPhoto = jasmine.createSpy('setDefaultPhoto');
    removePhoto = jasmine.createSpy('removePhoto');
    parse = jasmine.createSpy('parse');
    updateDog = jasmine.createSpy('updateDog').and.returnValue(NEVER);
    TestBed.configureTestingModule({
      imports: [EditdogComponent],
      providers: [
        provideRouter([]),
        { provide: PedigreeImportService, useValue: { parse } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: dog.id }) },
          },
        },
        { provide: DogService, useValue: { getDog: () => of(dog) } },
        { provide: DogpagesService, useValue: { getDogPages: () => of([]) } },
        {
          provide: FirestoreAdminDataService,
          useValue: {
            updateDog,
            savePhotoComment,
            setDefaultPhoto,
            removePhoto,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(EditdogComponent);
    editor = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('rejects unrelated links and saves a copied OFA dog record', async () => {
    await fixture.whenStable();
    const view: HTMLElement = fixture.nativeElement;
    const input = view.querySelector<HTMLInputElement>('input[name="ofaUrl"]');
    const enter = (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      editor.save();
    };
    for (const invalid of [
      'https://ofa.org/advanced-search/?quicksearch=Scout',
      'https://example.org/advanced-search/?appnum=2',
      'https://ofa.org/advanced-search/?appnum=unknown',
    ]) {
      enter(invalid);
      expect(updateDog).not.toHaveBeenCalled();
      expect(editor.formStatusMessage).toContain('individual dog record');
    }
    enter('https://www.ofa.org/advanced-search?f=sr&appnum=2');
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({
        ofaUrl: 'https://ofa.org/advanced-search/?appnum=2',
      }),
    );
  });

  it('requires an explicit gender before saving an imported dog with unknown gender', () => {
    editor.dog.gender = null;
    editor.dog.comments = 'Updated profile';
    editor.save();
    expect(updateDog).not.toHaveBeenCalled();
    expect(editor.formStatusMessage).toContain('Gender is required');
    editor.updateGender(false);
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ gender: false, comments: 'Updated profile' }),
    );
  });

  it('can clear the saved OFA record', () => {
    editor.dog.ofaUrl = '';
    editor.markUnsavedChanges();
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ ofaUrl: '' }),
    );
  });

  it('edits a legacy photo and makes another photo the default without saving pending dog edits', async () => {
    const original = editor.dog.photos[0];
    expect(original.detailUrl).toBe('original.jpg');
    const next = { ...original, id: 'next', detailUrl: 'next.jpg' };
    editor.dog.photos.push(next);
    editor.dog.cname = 'Unsaved name';
    editor.markUnsavedChanges();
    const captioned = { ...original, comment: 'First show' };
    editor.commentDrafts[original.id] = captioned.comment;
    savePhotoComment.and.resolveTo([captioned, next]);
    await editor.savePhoto(original, 'comment');
    expect(savePhotoComment).toHaveBeenCalledWith(
      'example',
      original.id,
      'First show',
    );
    expect(editor.dog.photos[0].comment).toBe('First show');
    setDefaultPhoto.and.resolveTo([next, captioned]);
    await editor.savePhoto(next, 'default');
    expect(setDefaultPhoto).toHaveBeenCalledWith('example', 'next');
    expect(editor.dog.photos).toEqual([next, captioned]);
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(updateDog).not.toHaveBeenCalled();
  });

  it('removes a confirmed photo and its comment draft while preserving unsaved record edits', async () => {
    const photo = editor.dog.photos[0];
    editor.dog.cname = 'New name';
    editor.markUnsavedChanges();
    editor.commentDrafts[photo.id] = 'New caption';
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    await editor.savePhoto(photo, 'remove');
    expect(removePhoto).not.toHaveBeenCalled();
    confirm.and.returnValue(true);
    removePhoto.and.resolveTo({ photos: [], cleanupIncomplete: false });
    await editor.savePhoto(photo, 'remove');
    expect(removePhoto).toHaveBeenCalledWith('example', photo);
    expect(editor.dog.photos).toEqual([]);
    expect(editor.commentDrafts[photo.id]).toBeUndefined();
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(updateDog).not.toHaveBeenCalled();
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

  it('previews a structured pedigree and persists it only on save', async () => {
    const pedigree = [{ position: 2, name: 'Sire', url: '', photo: '' }];
    parse.and.resolveTo(pedigree);
    editor.pedigreeHtml = '<table>fixture</table>';
    await editor.previewPedigree();
    expect(parse).toHaveBeenCalledWith('<table>fixture</table>');
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(updateDog).not.toHaveBeenCalled();
    expect(editor.pedigreeHtml).toBe('');
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ pedigree }),
    );
    expect(updateDog.calls.mostRecent().args[0].pedigreeHtml).toBeUndefined();
  });

  it('retains the existing pedigree when a replacement fails to parse', async () => {
    const original = [{ position: 2, name: 'Sire', url: '', photo: '' }];
    editor.dog.pedigree = original;
    editor.pedigreeHtml = 'incomplete';
    parse.and.rejectWith(new Error('Missing rows'));
    await editor.previewPedigree();
    expect(editor.pedigreeError).toBe('Missing rows');
    expect(editor.dog.pedigree).toEqual(original);
    editor.save();
    expect(updateDog).not.toHaveBeenCalled();
  });

  it('clears only the link for a renamed parent', () => {
    editor.dog.sireName = 'Another sire';
    editor.save();
    expect(updateDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ sireId: null, damId: 'mother' }),
    );
  });
});
