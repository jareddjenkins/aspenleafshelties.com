import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { Litter, litterStages } from './litter';
import { LitterProfileComponent } from './litter-profile.component';

@Component({
  selector: 'app-litters',
  imports: [LitterProfileComponent, MatTabsModule],
  styleUrls: ['../dogs/profile-tabs.component.css'],
  templateUrl: './litters.component.html',
})
export class LittersComponent {
  private readonly route = inject(ActivatedRoute).snapshot;
  readonly litters: Litter[] | null = this.route.data['litters'];
  readonly tabs = litterStages.map((stage) => ({
    stage,
    litters: this.litters?.filter((l) => l.stage === stage),
  }));
  readonly initialIndex = Math.max(
    0,
    litterStages.findIndex(
      (s) => s.toLowerCase() === this.route.queryParamMap.get('tab'),
    ),
  );
}
