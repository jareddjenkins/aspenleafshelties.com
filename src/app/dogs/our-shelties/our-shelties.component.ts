import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProfileTab, ProfileTabsComponent } from '../profile-tabs.component';

@Component({
  selector: 'app-our-shelties',
  templateUrl: './our-shelties.component.html',
  imports: [ProfileTabsComponent],
  standalone: true,
})
export class OurSheltiesComponent {
  private readonly route = inject(ActivatedRoute);
  readonly initialTabIndex =
    this.route.snapshot.queryParamMap.get('tab') === 'girls' ? 1 : 0;
  readonly tabs: ProfileTab[] = [
    {
      label: 'Boys',
      dogs: this.route.snapshot.data['boys'] ?? [],
      emptyTitle: 'No boys are listed right now.',
      emptyMessage:
        'Please check back soon for the dogs currently featured in our program.',
    },
    {
      label: 'Girls',
      dogs: this.route.snapshot.data['girls'] ?? [],
      emptyTitle: 'No girls are listed right now.',
      emptyMessage:
        'Please check back soon for the dogs currently featured in our program.',
    },
  ];
}
