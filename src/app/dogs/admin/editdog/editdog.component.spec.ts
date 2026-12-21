import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
} from '@angular/router';
import { of } from 'rxjs';

import { DogService } from '../../../dog.service';
import { DogpagesService } from '../../../dogpages.service';
import { FirestoreAdminDataService } from '../../../firebase/firestore-admin-data.service';
import { PedigreeImportService } from '../../../firebase/pedigree-import.service';
import { EditdogComponent } from './editdog.component';

describe('EditdogComponent', () => {
  let editor: EditdogComponent;
  let fixture: ComponentFixture<EditdogComponent>;
  let parse: jasmine.Spy;
  let saveDog: jasmine.Spy;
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
    saveDog = jasmine
      .createSpy('saveDog')
      .and.returnValue(new Promise<void>(() => {}));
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
            newDogId: jasmine
              .createSpy('newDogId')
              .and.returnValues('new-draft', 'second-draft'),
            saveDog,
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

  it('opens in detail view and switches the same draft between detail and profile', async () => {
    await fixture.whenStable();
    const view: HTMLElement = fixture.nativeElement;
    const preview = Array.from(view.querySelectorAll('details')).find(
      (panel) =>
        panel.querySelector('summary')?.textContent.trim() === 'Preview',
    );
    const toggle = (label: string) => {
      Array.from(preview.querySelectorAll('button'))
        .find((button) => button.textContent.trim() === label)
        .click();
      fixture.detectChanges();
    };

    expect(preview.innerText).toContain('View OFA health record');
    toggle('Profile');
    expect(editor.hasUnsavedChanges).toBeFalse();
    expect(preview.innerText).not.toContain('View OFA health record');

    const name = view.querySelector<HTMLInputElement>('input[name="cname"]');
    name.value = 'Unsaved call name';
    name.dispatchEvent(new Event('input'));
    editor.addAccomplishment();
    editor.dog.accomplishments[0].title = 'Best of Breed';
    editor.dog.pedigree = [
      { position: 2, name: 'Sire', url: '', photo: '' },
      { position: 3, name: 'Dam', url: '', photo: '' },
    ];
    fixture.detectChanges();
    expect(preview.querySelector('h2')?.textContent.trim()).toBe(name.value);
    expect(preview.innerText).not.toContain('Best of Breed');
    expect(preview.innerText).not.toContain('Show pedigree');

    toggle('Detail page');
    expect(preview.querySelectorAll('h1, h2').length).toBe(1);
    expect(preview.querySelector('h1')?.textContent.trim()).toBe(name.value);
    expect(preview.innerText).toContain('Best of Breed');
    expect(preview.innerText).toContain('Show pedigree');
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(saveDog).not.toHaveBeenCalled();
  });

  it('retries the same new profile and its selected pages after an unconfirmed save', async () => {
    spyOn(
      TestBed.inject(ActivatedRoute).snapshot.paramMap,
      'get',
    ).and.returnValue(null);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(
      true,
    );
    editor.getDog();
    Object.assign(editor.dog, {
      cname: 'Scout',
      rname: 'Example Scout',
      gender: true,
    });
    editor.onPageSelectionChange('boys', true);
    editor.onPageSelectionChange('available', true);
    const committedIds = new Set<string>();
    saveDog.and.callFake(async (dog) => {
      committedIds.add(dog.id);
      if (saveDog.calls.count() === 1) throw new Error('Save not confirmed.');
    });
    const first = editor.save();
    await editor.save();
    await first;
    expect(saveDog).toHaveBeenCalledTimes(1);
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(editor.formStatusMessage).toBe('Save not confirmed.');
    expect(navigate).not.toHaveBeenCalled();

    editor.onPageSelectionChange('available', false);
    await editor.save();
    expect([...committedIds]).toEqual(['new-draft']);
    expect(saveDog).toHaveBeenCalledTimes(2);
    expect(saveDog.calls.allArgs().map((args) => args[1])).toEqual([
      new Map([
        ['boys', true],
        ['available', true],
      ]),
      new Map([
        ['boys', true],
        ['available', false],
      ]),
    ]);
    expect(editor.hasUnsavedChanges).toBeFalse();
    expect(navigate).toHaveBeenCalledWith(['/admin/editdog', 'new-draft'], {
      replaceUrl: true,
    });
  });

  it('keeps Save available when a page change is undone after a failed confirmation', async () => {
    saveDog.and.rejectWith(new Error('Save not confirmed.'));
    editor.onPageSelectionChange('boys', true);
    await editor.save();
    editor.onPageSelectionChange('boys', false);
    expect(editor.hasUnsavedChanges).toBeTrue();

    saveDog.and.resolveTo();
    await editor.save();
    expect(saveDog.calls.mostRecent().args[1]).toEqual(
      new Map([['boys', false]]),
    );
    expect(editor.hasUnsavedChanges).toBeFalse();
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
      expect(saveDog).not.toHaveBeenCalled();
      expect(editor.formStatusMessage).toContain('individual dog record');
    }
    enter('https://www.ofa.org/advanced-search?f=sr&appnum=2');
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({
        ofaUrl: 'https://ofa.org/advanced-search/?appnum=2',
      }),
      new Map(),
    );
  });

  it('requires an explicit gender before saving an imported dog with unknown gender', () => {
    editor.dog.gender = null;
    editor.dog.comments = 'Updated profile';
    editor.save();
    expect(saveDog).not.toHaveBeenCalled();
    expect(editor.formStatusMessage).toContain('Gender is required');
    editor.updateGender(false);
    editor.save();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ gender: false, comments: 'Updated profile' }),
      new Map(),
    );
  });

  it('can clear the saved OFA record', () => {
    editor.dog.ofaUrl = '';
    editor.markUnsavedChanges();
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.save();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ ofaUrl: '' }),
      new Map(),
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
    fixture.detectChanges();
    const view: HTMLElement = fixture.nativeElement;
    expect(view.querySelector('figcaption')?.textContent).toContain(
      'First show',
    );
    setDefaultPhoto.and.resolveTo([next, captioned]);
    await editor.savePhoto(next, 'default');
    expect(setDefaultPhoto).toHaveBeenCalledWith('example', 'next');
    expect(editor.dog.photos).toEqual([next, captioned]);
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(saveDog).not.toHaveBeenCalled();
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
    expect(saveDog).not.toHaveBeenCalled();
  });

  it('rejects an empty title and tracks removal of an unsaved entry', () => {
    editor.addAccomplishment();
    expect(editor.hasUnsavedChanges).toBeTrue();
    editor.dog.accomplishments[0].title = '   ';
    editor.save();
    expect(saveDog).not.toHaveBeenCalled();
    editor.removeAccomplishment(0);
    expect(editor.hasUnsavedChanges).toBeFalse();
  });

  it('saves multiple entries newest first without dropping parent links', () => {
    editor.addAccomplishment();
    editor.dog.accomplishments[0].title = 'First win';
    editor.addAccomplishment();
    editor.dog.accomplishments[0].title = 'Championship';
    editor.save();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({
        sireId: 'father',
        damId: 'mother',
        accomplishments: [
          { title: 'Championship', date: '', note: '' },
          { title: 'First win', date: '', note: '' },
        ],
      }),
      new Map(),
    );
  });

  it('previews a structured pedigree and persists it only on save', async () => {
    const pedigree = [{ position: 2, name: 'Sire', url: '', photo: '' }];
    parse.and.resolveTo(pedigree);
    editor.pedigreeHtml = '<table>fixture</table>';
    await editor.previewPedigree();
    expect(parse).toHaveBeenCalledWith('<table>fixture</table>');
    expect(editor.hasUnsavedChanges).toBeTrue();
    expect(saveDog).not.toHaveBeenCalled();
    expect(editor.pedigreeHtml).toBe('');
    editor.save();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ pedigree }),
      new Map(),
    );
    expect(saveDog.calls.mostRecent().args[0].pedigreeHtml).toBeUndefined();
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
    expect(saveDog).not.toHaveBeenCalled();
  });

  it('clears only the link for a renamed parent', () => {
    editor.dog.sireName = 'Another sire';
    editor.save();
    expect(saveDog).toHaveBeenCalledWith(
      jasmine.objectContaining({ sireId: null, damId: 'mother' }),
      new Map(),
    );
  });
});
