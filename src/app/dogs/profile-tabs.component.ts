import { Component, Input } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { DogsComponent } from './dogs.component';
import { Dog } from './model/dog';

export interface ProfileTab {
  label: string;
  dogs: Dog[];
  emptyTitle: string;
  emptyMessage: string;
}

@Component({
  selector: 'app-profile-tabs',
  templateUrl: './profile-tabs.component.html',
  styleUrls: ['./profile-tabs.component.css'],
  imports: [DogsComponent, MatTabsModule],
  standalone: true,
})
export class ProfileTabsComponent {
  @Input({ required: true }) tabs: ProfileTab[];
  @Input() initialIndex = 0;
  @Input() showPlacement = false;
}
