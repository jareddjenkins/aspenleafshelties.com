import { Component, Input, OnChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, NgTemplateOutlet } from '@angular/common';

import { Dog, DogPhoto } from './model/dog';
import {
  DEFAULT_DOG_IMAGE_URL,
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
    NgTemplateOutlet,
    MatButtonModule,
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

  selectedPhotoIndex = 0;
  copiedPhotoLink = false;
  manualPhotoLink = '';

  get selectedPhoto(): DogPhoto | undefined {
    return this.imageVariant === 'detail'
      ? this.dog?.photos?.[this.selectedPhotoIndex]
      : undefined;
  }

  selectPhoto(index: number): void {
    this.copiedPhotoLink = false;
    this.manualPhotoLink = '';
    this.selectedPhotoIndex = index;
    this.imageLoadFailed = false;
  }

  async sharePhoto(): Promise<void> {
    const photo = this.selectedPhoto;
    if (!photo) return;
    const url = new URL(
      'detail/' + encodeURIComponent(this.dog.id),
      document.baseURI,
    );
    url.searchParams.set('photo', photo.id);
    this.copiedPhotoLink = false;
    this.manualPhotoLink = '';

    if (navigator.share) {
      try {
        await navigator.share({ title: this.displayName, url: url.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url.href);
        if (this.selectedPhoto === photo) this.copiedPhotoLink = true;
        return;
      }
    } catch {
      // A browser may deny clipboard access even on HTTPS.
    }
    if (this.selectedPhoto === photo) this.manualPhotoLink = url.href;
  }

  get canViewPhoto(): boolean {
    return (
      this.imageVariant === 'detail' &&
      !!getPreferredDogImage(this.dog, 'detail')
    );
  }

  stepPhoto(direction: number): void {
    const count = this.dog.photos?.length ?? 0;
    if (count > 1) {
      this.selectPhoto((this.selectedPhotoIndex + direction + count) % count);
    }
  }

  private swipeStart?: Touch;

  startSwipe(event: TouchEvent): void {
    this.swipeStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }

  endSwipe(event: TouchEvent): void {
    const start = this.swipeStart;
    this.swipeStart = undefined;
    const end = event.changedTouches[0];
    if (
      !start ||
      !end ||
      start.identifier !== end.identifier ||
      !(this.dog.photos?.length > 1)
    )
      return;

    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;

    // A horizontal swipe on the photo button must not also open the viewer.
    if (event.cancelable) event.preventDefault();
    this.stepPhoto(dx < 0 ? 1 : -1);
  }

  private imageLoadFailed = false;

  get profileLink(): string | null {
    if (!this.dog?.id || this.clickTarget === 'none') {
      return null;
    }
    const path = this.clickTarget === 'edit' ? '/admin/editdog' : '/detail';
    return `${path}/${this.dog.id}`;
  }

  ngOnChanges(): void {
    const index = this.dog?.photos?.findIndex(
      (photo) => photo.id === this.initialPhotoId,
    );
    this.selectPhoto(Math.max(0, index ?? 0));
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
    const preferredImage =
      this.selectedPhoto?.detailUrl ||
      getPreferredDogImage(this.dog, this.imageVariant);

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
