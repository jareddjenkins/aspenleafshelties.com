import { Component, Input, OnChanges } from '@angular/core';
import { PedigreeComponent } from './shared/pedigree.component';
import { ofaRecordUrl } from './shared/ofa-record';
import { PhotoGalleryComponent } from '../photo-gallery/photo-gallery.component';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';

import { Dog, DogPhoto } from './model/dog';
import {
  DEFAULT_DOG_IMAGE_URL,
  getDogPhotos,
  getPreferredDogImage,
  isUsableDogImageUrl,
} from './shared/dog-image';

@Component({
  selector: 'app-dogs',
  templateUrl: './dogs.component.html',
  styleUrls: ['./shared/profile.css', './dogs.component.css'],
  imports: [
    DatePipe,
    CurrencyPipe,
    RouterLink,
    PhotoGalleryComponent,
    PedigreeComponent,
  ],
  standalone: true,
})
export class DogsComponent implements OnChanges {
  @Input() dog: Dog;

  @Input() showStatusBanner = false;

  @Input() imageVariant: 'card' | 'detail' = 'card';

  @Input() prioritizeImage = false;

  @Input() showPrice = false;
  @Input() fromAvailable = false;

  @Input() clickTarget: 'detail' | 'edit' | 'none' = 'detail';

  @Input() initialPhotoId: string | null = null;

  galleryPhotos: DogPhoto[] = [];
  readonly ofaRecordUrl = ofaRecordUrl;
  readonly fallback = DEFAULT_DOG_IMAGE_URL;
  private imageLoadFailed = false;

  get profileLink(): string | null {
    if (!this.dog?.id || this.clickTarget === 'none') {
      return null;
    }
    const path = this.clickTarget === 'edit' ? '/admin/editdog' : '/detail';
    return `${path}/${this.dog.id}`;
  }

  ngOnChanges(): void {
    this.imageLoadFailed = false;
    this.galleryPhotos =
      this.imageVariant === 'detail' && this.dog
        ? getDogPhotos(this.dog).map((photo) =>
            photo.detailUrl
              ? photo
              : {
                  ...photo,
                  detailUrl: getPreferredDogImage(this.dog, 'detail'),
                },
          )
        : [];
  }

  get statusLabel(): string | null {
    if (this.dog?.status === 'reserved') {
      return 'Reserved';
    }

    if (this.dog?.status === 'sold') {
      return 'Sold';
    }

    return null;
  }

  get imageUrl(): string {
    const preferredImage = getPreferredDogImage(this.dog, this.imageVariant);

    if (this.imageLoadFailed || !isUsableDogImageUrl(preferredImage)) {
      return DEFAULT_DOG_IMAGE_URL;
    }

    return preferredImage;
  }

  get imageLoading(): 'eager' | 'lazy' {
    return this.prioritizeImage || this.imageVariant === 'detail'
      ? 'eager'
      : 'lazy';
  }

  get imageDecoding(): 'sync' | 'async' {
    return this.prioritizeImage || this.imageVariant === 'detail'
      ? 'sync'
      : 'async';
  }

  get imageFetchPriority(): 'high' | null {
    return this.prioritizeImage ? 'high' : null;
  }

  get hasPrice(): boolean {
    return (
      this.showPrice &&
      typeof this.dog?.price === 'number' &&
      Number.isFinite(this.dog.price)
    );
  }

  get displayName(): string {
    return this.callName || this.registeredName;
  }

  get registeredName(): string {
    return this.normalizedText(this.dog?.rname);
  }

  get imageAltText(): string {
    return this.displayName
      ? `Picture of ${this.displayName}`
      : 'Picture of dog';
  }

  get callName(): string {
    return this.normalizedText(this.dog?.cname);
  }

  get sireName(): string {
    return this.normalizedText(this.dog?.sireName);
  }

  get damName(): string {
    return this.normalizedText(this.dog?.damName);
  }

  get comments(): string {
    return this.normalizedText(this.dog?.comments);
  }

  get commentExcerpt(): string | null {
    if (
      this.imageVariant !== 'card' ||
      this.clickTarget !== 'detail' ||
      !this.dog?.id
    ) {
      return null;
    }

    // Capture 240 characters and the next character, including paragraph breaks.
    const match = /^(.{240})(.)/su.exec(this.comments);
    if (!match) return null;

    const [, prefix, nextCharacter] = match;
    const excerpt = /\s/.test(nextCharacter)
      ? prefix
      : prefix.replace(/\s+\S*$/, '');
    return excerpt.trimEnd() + '…';
  }

  get hasDob(): boolean {
    if (!this.dog?.dob) {
      return false;
    }

    const date =
      this.dog.dob instanceof Date ? this.dog.dob : new Date(this.dog.dob);
    return !Number.isNaN(date.getTime());
  }

  handleImageError(): void {
    if (!this.imageLoadFailed) {
      this.imageLoadFailed = true;
    }
  }

  private normalizedText(value: string | null | undefined): string {
    return typeof value === 'string' ? value.trim() : '';
  }
}
