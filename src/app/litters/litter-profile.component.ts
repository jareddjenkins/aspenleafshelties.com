import { DatePipe } from '@angular/common';
import { Component, Input, OnChanges, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEFAULT_DOG_IMAGE_URL } from '../dogs/shared/dog-image';
import { Litter, LitterUpdate, litterCover, litterPhotoId } from './litter';
import { GalleryPhoto } from '../photo-gallery/gallery-photo';
import { PhotoGalleryComponent } from '../photo-gallery/photo-gallery.component';

@Component({
  selector: 'app-litter-profile',
  imports: [DatePipe, RouterLink, PhotoGalleryComponent],
  templateUrl: './litter-profile.component.html',
  styleUrls: ['../dogs/shared/profile.css'],
})
export class LitterProfileComponent implements OnChanges {
  @Input({ required: true }) litter: Litter;
  @Input() detail = false;
  @Input() first = false;
  @Input() initialPhotoId: string | null = null;
  @ViewChild(PhotoGalleryComponent) private gallery?: PhotoGalleryComponent;
  photos: GalleryPhoto[] = [];
  cover?: LitterUpdate;
  readonly fallback = DEFAULT_DOG_IMAGE_URL;
  useFallback(image: HTMLImageElement) {
    if (!image.src.endsWith(this.fallback)) image.src = this.fallback;
  }

  ngOnChanges() {
    this.cover = litterCover(this.litter);
    if (!this.detail || !this.cover) {
      this.photos = [];
      return;
    }
    const updates = [
      this.cover,
      ...this.litter.updates.filter(
        (update) => update.photo && update !== this.cover,
      ),
    ];
    this.photos = updates.map((update) => ({
      id: litterPhotoId(update),
      cardUrl: update.photo,
      detailUrl: update.photo,
      comment: update.caption,
      alt: update.caption || this.litter.title,
    }));
  }

  openUpdatePhoto(update: LitterUpdate) {
    this.gallery?.openPhoto(litterPhotoId(update));
  }
}
