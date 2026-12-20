import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  inject,
  ViewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { PhotoSelection } from './photo-selection';
import { GalleryPhoto } from './gallery-photo';

@Component({
  selector: 'app-photo-gallery',
  imports: [NgTemplateOutlet, MatButtonModule],
  templateUrl: './photo-gallery.component.html',
  styleUrl: './photo-gallery.component.css',
})
export class PhotoGalleryComponent implements OnChanges, OnDestroy {
  private readonly selection = inject(PhotoSelection, { optional: true });

  @Input({ required: true }) photos: GalleryPhoto[];
  @Input({ required: true }) name: string;
  @Input({ required: true }) alt: string;
  @Input({ required: true }) fallback: string;
  @Input() initialPhotoId: string | null = null;

  @ViewChild('viewer') private viewer?: ElementRef<HTMLDialogElement>;

  ngOnChanges(): void {
    this.selectPhoto(
      Math.max(
        0,
        this.photos.findIndex((photo) => photo.id === this.initialPhotoId),
      ),
    );
  }

  selectedPhotoIndex = 0;

  get selectedPhoto(): GalleryPhoto | undefined {
    return this.photos[this.selectedPhotoIndex];
  }

  openPhoto(id: string): void {
    const index = this.photos.findIndex((photo) => photo.id === id);
    if (index < 0 || !this.viewer) return;
    this.selectPhoto(index);
    this.viewer.nativeElement.showModal();
  }

  selectPhoto(index: number): void {
    this.selectedPhotoIndex = index;
    if (this.selection) this.selection.id = this.selectedPhoto?.id ?? null;
    this.imageLoadFailed = false;
  }

  ngOnDestroy(): void {
    if (this.selection) this.selection.id = null;
  }

  stepPhoto(direction: number): void {
    const count = this.photos.length;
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
      this.photos.length < 2
    )
      return;

    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy)) return;

    // A horizontal swipe on the photo button must not also open the viewer.
    if (event.cancelable) event.preventDefault();
    this.stepPhoto(dx < 0 ? 1 : -1);
  }

  imageLoadFailed = false;

  get imageUrl(): string {
    return (
      (!this.imageLoadFailed && this.selectedPhoto?.detailUrl) || this.fallback
    );
  }
}
