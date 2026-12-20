import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { newLitter } from '../../../litters/litter';
import { LitterEditorComponent } from './litter-editor.component';
import { LitterWriter } from './litter-writer.service';

describe('Litter editor', () => {
  const writer = jasmine.createSpyObj<LitterWriter>('writer', ['save']);

  beforeEach(() => {
    writer.save.calls.reset();
    writer.save.and.resolveTo();
    TestBed.configureTestingModule({
      imports: [LitterEditorComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: LitterWriter, useValue: writer },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {
                litter: { ...newLitter('summer'), title: 'Summer litter' },
                dogs: [{ id: '1', rname: 'Aspenleaf sire', gender: true }],
              },
            },
          },
        },
      ],
    });
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  it('saves a sire-only record, then adds a dated birth note to that record', async () => {
    const editor = TestBed.createComponent(
      LitterEditorComponent,
    ).componentInstance;
    editor.selectParent('sire', '1');
    await editor.save();
    const [planned] = writer.save.calls.mostRecent().args;
    expect(planned.sire).toEqual({ id: '1', name: 'Aspenleaf sire' });
    expect(planned.dam.name).toBe('');
    expect(planned.stage).toBe('Upcoming');

    editor.litter.stage = 'Current';
    editor.addUpdate();
    editor.litter.updates[0].note = 'The puppies were born this morning.';
    await editor.save();
    const [current] = writer.save.calls.mostRecent().args;
    expect(current.id).toBe('summer');
    expect(current.stage).toBe('Current');
    expect(current.updates[0].date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(current.updates[0].note).toContain('born');
  });

  it('changes the cover and removes a photo without deleting its dated note', async () => {
    const editor = TestBed.createComponent(
      LitterEditorComponent,
    ).componentInstance;
    editor.addUpdate();
    editor.addUpdate();
    const [first, second] = editor.litter.updates;
    Object.assign(first, { photo: 'first.jpg', caption: 'First photo' });
    Object.assign(second, { photo: 'second.jpg', note: 'Eyes open today.' });
    editor.setCover(first);
    editor.setCover(second);
    expect(first.isCover).toBeFalsy();
    expect(second.isCover).toBeTrue();
    editor.removePhoto(second, document.createElement('input'));
    await editor.save();
    const [saved] = writer.save.calls.mostRecent().args;
    expect(saved.updates[1].note).toBe('Eyes open today.');
    expect(saved.updates[1].photo).toBe('');
    expect(saved.updates[1].isCover).toBeFalsy();
  });

  it('keeps an empty update from being published', async () => {
    const editor = TestBed.createComponent(
      LitterEditorComponent,
    ).componentInstance;
    editor.addUpdate();
    await editor.save();
    expect(writer.save).not.toHaveBeenCalled();
    expect(editor.error).toContain('note or photo');
  });
});
