import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Litter } from '../../../litters/litter';

@Component({
  selector: 'app-admin-litters',
  imports: [RouterLink, MatButtonModule],
  template: ` <div class="stack">
    <div class="cluster">
      <h1 class="workspace-title">Litters</h1>
      <a mat-flat-button routerLink="/admin/litters/new">+ New litter</a>
    </div>
    @if (litters) {
      @for (litter of litters; track litter.id) {
        <div class="cluster panel">
          <a
            class="text-link standalone-link"
            [routerLink]="['/admin/litters', litter.id]"
            >{{ litter.title }}</a
          >
          <span>{{ litter.stage }}</span>
        </div>
      } @empty {
        <p>No litters have been added.</p>
      }
    } @else {
      <p role="alert">Couldn’t load the litters. Please try again.</p>
    }
  </div>`,
})
export class LitterListComponent {
  readonly litters: Litter[] | null =
    inject(ActivatedRoute).snapshot.data['litters'];
}
