import { DetailShareComponent } from '../../../detail-share/detail-share.component';
import { PhotoSelection } from '../../../photo-gallery/photo-selection';
import { Component, OnInit, Input, inject } from '@angular/core';

import { ActivatedRoute, RouterLink } from '@angular/router';

import { Location } from '@angular/common';

import { Dog } from '../../model/dog';
import { PedigreeComponent } from '../pedigree.component';
import { DogsComponent } from '../../dogs.component';

@Component({
  selector: 'app-dog-detail',
  templateUrl: './dog-detail.component.html',
  styleUrls: ['./dog-detail.component.css'],
  providers: [PhotoSelection],
  imports: [DetailShareComponent, DogsComponent, PedigreeComponent, RouterLink],
  standalone: true,
})
export class DogDetailComponent implements OnInit {
  protected readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  @Input() dog: Dog | undefined;

  showInput = false;
  fromAvailable = false;

  ngOnInit(): void {
    this.dog = this.route.snapshot.data['dog'];
    this.fromAvailable =
      this.route.snapshot.queryParamMap.get('from') === 'available';
  }

  goBack(): void {
    this.location.back();
  }

  public toggleInput() {
    this.showInput = !this.showInput;
  }
}
