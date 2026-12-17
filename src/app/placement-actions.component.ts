import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-placement-actions',
  standalone: true,
  imports: [MatButtonModule, RouterLink],
  host: { class: 'cluster page-actions' },
  template: `
    @if (questionnaireEnabled) {
      <a matButton="filled" routerLink="/questionnaire">Start questionnaire</a>
    }
    <a class="text-link" routerLink="/getting-a-sheltie">How placement works</a>
  `,
})
export class PlacementActionsComponent {
  readonly questionnaireEnabled = environment.questionnaireEnabled;
}
