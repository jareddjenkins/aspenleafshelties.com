import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Dog } from '../../model/dog';
import { Litter, LitterUpdate, litterStages } from '../../../litters/litter';
import { AdminHeaderService } from '../admin-header.service';
import { LitterWriter } from './litter-writer.service';

@Component({
  selector: 'app-litter-editor',
  templateUrl: './litter-editor.component.html',
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    RouterLink,
  ],
  styles: [
    'fieldset { margin: 0; padding: 0; border: 0; min-width: 0; } img { max-height: 12rem; }',
  ],
})
export class LitterEditorComponent implements OnInit, OnDestroy {
  private readonly header = inject(AdminHeaderService);
  private readonly writer = inject(LitterWriter);
  private readonly router = inject(Router);
  private readonly data = inject(ActivatedRoute).snapshot.data;
  @ViewChild('editor') private form?: ElementRef<HTMLFormElement>;

  readonly litter: Litter | undefined = this.data['litter'];
  readonly dogs: Dog[] | null = this.data['dogs'];
  readonly stages = litterStages;
  readonly roles = ['sire', 'dam'] as const;
  readonly files = new Map<LitterUpdate, File>();
  saving = false;
  error = '';
  private destroyed = false;

  ngOnInit() {
    this.setHeader();
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.header.clear();
  }

  selectParent(role: 'sire' | 'dam', id: string) {
    const dog = this.dogs?.find((d) => d.id === id);
    this.litter![role] = {
      id: dog?.id ?? null,
      name: dog?.rname || dog?.cname || '',
    };
  }

  addUpdate() {
    const now = new Date();
    const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
    this.litter!.updates.unshift({
      date,
      note: '',
      photo: '',
      photoPath: '',
      caption: '',
    });
  }

  removeUpdate(entry: LitterUpdate) {
    this.litter!.updates = this.litter!.updates.filter(
      (update) => update !== entry,
    );
    this.files.delete(entry);
  }

  setCover(entry: LitterUpdate | null) {
    for (const update of this.litter!.updates) {
      if (update === entry) update.isCover = true;
      else delete update.isCover;
    }
  }

  removePhoto(entry: LitterUpdate, input: HTMLInputElement) {
    this.files.delete(entry);
    input.value = '';
    entry.photo = '';
    entry.photoPath = '';
    entry.caption = '';
    delete entry.isCover;
    if (!entry.note.trim()) this.removeUpdate(entry);
  }

  selectPhoto(entry: LitterUpdate, input: HTMLInputElement) {
    const file = input.files?.[0];
    if (file) this.files.set(entry, file);
    else this.files.delete(entry);
  }

  async save() {
    if (this.saving || !this.litter) return;
    this.error = '';
    if (
      !this.litter.title.trim() ||
      this.litter.updates.some(
        (u) => !u.note.trim() && !u.photo && !this.files.has(u),
      )
    ) {
      this.error =
        'Give the litter a name and include a note or photo in each update.';
      this.setHeader();
      return;
    }
    this.saving = true;
    this.setHeader();
    try {
      await this.writer.save(this.litter, this.files);
      if (!this.destroyed) await this.router.navigate(['/admin/litters']);
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Could not save the litter.';
    } finally {
      this.saving = false;
      if (!this.destroyed) this.setHeader();
    }
  }

  private setHeader() {
    this.header.setState({
      actions:
        this.litter && this.dogs
          ? [
              {
                label: 'Save litter',
                disabled: this.saving,
                busy: this.saving,
                pendingLabel: 'Saving…',
                handler: () => this.form?.nativeElement.requestSubmit(),
              },
            ]
          : [],
      banners: this.error
        ? [{ tone: 'error', label: 'Unable to save', message: this.error }]
        : [],
    });
  }
}
