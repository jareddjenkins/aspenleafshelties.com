import { Component } from '@angular/core';
import { PlacementActionsComponent } from '../placement-actions.component';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-contact',
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css'],
  imports: [PlacementActionsComponent],
  standalone: true,
})
export class ContactComponent {
  readonly questionnaireEnabled = environment.questionnaireEnabled;
}
