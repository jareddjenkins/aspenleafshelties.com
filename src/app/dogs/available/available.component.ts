import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ProfileTab, ProfileTabsComponent } from '../profile-tabs.component';

@Component({
  selector: 'app-available',
  templateUrl: './available.component.html',
  imports: [ProfileTabsComponent, MatButtonModule, RouterLink],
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
        'Thinking ahead to a future litter? We’d love to hear about your family.',
    },
    {
      label: 'Show',
      dogs: this.route.snapshot.data['showPuppies'] ?? [],
      emptyTitle: 'No show puppies right now.',
      emptyMessage: 'We’ll share updates here as we evaluate our puppies.',
    },
    {
      label: 'Adults',
      dogs: this.route.snapshot.data['adults'] ?? [],
      emptyTitle: 'No adults available right now.',
      emptyMessage:
        'We rarely place an adult. When we do, it’s usually with a family we already know.',
    },
  ];
}
