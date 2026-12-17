import { Component, inject } from '@angular/core';
import { PlacementActionsComponent } from '../../placement-actions.component';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ProfileTab, ProfileTabsComponent } from '../profile-tabs.component';

@Component({
  selector: 'app-available',
  templateUrl: './available.component.html',
  imports: [ProfileTabsComponent, PlacementActionsComponent],
  standalone: true,
})
export class AvailableComponent {
  private readonly route = inject(ActivatedRoute);
  readonly questionnaireEnabled = environment.questionnaireEnabled;
  readonly tabs: ProfileTab[] = [
    {
      label: 'Companions',
      dogs: this.route.snapshot.data['companionPuppies'] ?? [],
      emptyTitle: 'No companion puppies right now.',
      emptyMessage:
        'We would be happy to talk through timing and upcoming companion placements.',
    },
    {
      label: 'Show',
      dogs: this.route.snapshot.data['showPuppies'] ?? [],
      emptyTitle: 'No show puppies right now.',
      emptyMessage:
        'Please check back for future evaluations and upcoming litters.',
    },
    {
      label: 'Adults',
      dogs: this.route.snapshot.data['adults'] ?? [],
      emptyTitle: 'No adults available right now.',
      emptyMessage:
        'Adult opportunities are uncommon, but we update this page when the right match becomes available.',
    },
  ];
}
