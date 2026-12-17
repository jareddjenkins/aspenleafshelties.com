import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PUBLIC_NAVIGATION } from '../navigation';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css'],
  imports: [RouterLink],
  standalone: true,
})
export class FooterComponent {
  readonly navRoutes = PUBLIC_NAVIGATION;
}
