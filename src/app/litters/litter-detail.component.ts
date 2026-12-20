import { DetailShareComponent } from '../detail-share/detail-share.component';
import { PhotoSelection } from '../photo-gallery/photo-selection';
import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LitterProfileComponent } from './litter-profile.component';

@Component({
  selector: 'app-litter-detail',
  providers: [PhotoSelection],
  imports: [
    DetailShareComponent,
    AsyncPipe,
    DatePipe,
    LitterProfileComponent,
    RouterLink,
  ],
  templateUrl: './litter-detail.component.html',
  styleUrls: ['./litter-detail.component.css'],
})
export class LitterDetailComponent {
  readonly route = inject(ActivatedRoute);
}
