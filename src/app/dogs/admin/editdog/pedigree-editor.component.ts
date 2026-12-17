import { Component, Input, OnDestroy, inject, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { DogService } from '../../../dog.service';
import { Dog } from '../../model/dog';
import { ancestor, branches, role } from '../../model/pedigree';

@Component({
  selector: 'app-pedigree-editor',
  imports: [
    FormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatInputModule,
    NgTemplateOutlet,
  ],
  templateUrl: './pedigree-editor.component.html',
  styleUrls: ['./pedigree-editor.component.css'],
})
export class PedigreeEditorComponent implements OnDestroy {
  private readonly dogService = inject(DogService);
  @Input({ required: true }) dog: Dog;
  @Input() saving = false;
  readonly changed = output<void>();
  readonly fileChanged = output<File | null>();
  readonly branches = branches;
  readonly role = role;
  readonly ancestor = ancestor;
  suggestions?: Dog[];
  imageError = '';
  private preview = '';

  loadSuggestions() {
    this.dogService.getDogs().subscribe((dogs) => {
      this.suggestions = dogs.filter((dog) => dog.id !== this.dog.id);
    });
  }

  matches(name: string) {
    if (!this.suggestions || !name?.trim()) return [];
    const query = name.trim().toLowerCase();
    return this.suggestions
      .filter((dog) =>
        [dog.cname, dog.rname].some((value) =>
          value?.toLowerCase().includes(query),
        ),
      )
      .slice(0, 8);
  }

  readonly displayName = (value: Dog | string) =>
    typeof value === 'string' ? value : value?.rname || value?.cname || '';

  update(position: string, value: Dog | string) {
    const name = this.displayName(value);
    const dogId = typeof value === 'string' ? null : value.id;
    if (position === 's') {
      this.dog.sireName = name;
      this.dog.sireId = dogId;
    } else if (position === 'd') {
      this.dog.damName = name;
      this.dog.damId = dogId;
    } else {
      const others = (this.dog.ancestors ?? []).filter(
        (entry) => entry.position !== position,
      );
      if (name) others.push({ position, name, dogId });
      this.dog.ancestors = others.sort((a, b) =>
        a.position.localeCompare(b.position),
      );
    }
    this.changed.emit();
  }

  chooseImage(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    this.imageError = '';
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 10 * 1024 * 1024
    ) {
      this.imageError = 'Choose a JPEG, PNG or WebP image up to 10 MB.';
      return;
    }
    this.releasePreview();
    this.preview = URL.createObjectURL(file);
    this.dog.pedigreeImageUrl = this.preview;
    this.fileChanged.emit(file);
  }

  removeImage() {
    this.releasePreview();
    this.imageError = '';
    this.dog.pedigreeImageUrl = '';
    this.fileChanged.emit(null);
  }

  private releasePreview() {
    if (this.preview) URL.revokeObjectURL(this.preview);
    this.preview = '';
  }

  ngOnDestroy() {
    this.releasePreview();
  }
}
