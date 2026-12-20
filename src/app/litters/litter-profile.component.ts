import { DatePipe } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEFAULT_DOG_IMAGE_URL } from '../dogs/shared/dog-image';
import { Litter } from './litter';

@Component({
  selector: 'app-litter-profile',
  imports: [DatePipe, RouterLink],
  templateUrl: './litter-profile.component.html',
  styleUrls: ['../dogs/shared/profile.css'],
})
export class LitterProfileComponent {
  @Input({ required: true }) litter: Litter;
  @Input() detail = false;
  @Input() first = false;
  readonly fallback = DEFAULT_DOG_IMAGE_URL;
  useFallback(image: HTMLImageElement) {
    if (!image.src.endsWith(this.fallback)) image.src = this.fallback;
  }

  get cover() {
    return this.litter.updates.find((update) => update.photo);
  }
}
