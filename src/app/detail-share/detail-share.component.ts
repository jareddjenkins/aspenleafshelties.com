import { Clipboard } from '@angular/cdk/clipboard';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Component, inject, Input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { PhotoSelection } from '../photo-gallery/photo-selection';

@Component({
  selector: 'app-detail-share',
  imports: [MatButtonModule],
  template: `
    <div class="detail-actions">
      <ng-content />
      @if (pageTitle) {
        <button matButton type="button" aria-label="Share" (click)="share()">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path
              d="M6 12 18 5M6 12l12 7"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
            <circle cx="6" cy="12" r="3.25" />
            <circle cx="18" cy="5" r="3.25" />
            <circle cx="18" cy="19" r="3.25" />
          </svg>
          <span class="share-label">Share</span>
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .detail-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
      }
      button {
        flex-shrink: 0;
      }
      svg {
        vertical-align: middle;
      }
      .share-label {
        margin-inline-start: 0.25rem;
      }
      @media (max-width: 799px) {
        .share-label {
          display: none;
        }
        button {
          min-width: var(--tap-target);
          height: var(--tap-target);
          padding: 0;
        }
      }
    `,
  ],
})
export class DetailShareComponent {
  @Input() pageTitle?: string;
  private readonly selection = inject(PhotoSelection);
  private readonly clipboard = inject(Clipboard);
  private readonly snackBar = inject(MatSnackBar);

  async share(): Promise<void> {
    const url = new URL(window.location.pathname, window.location.origin);
    if (this.selection.id) url.searchParams.set('photo', this.selection.id);

    // The synchronous copy also works on HTTP LAN previews.
    let copied = this.clipboard.copy(url.href);
    if (!copied && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url.href);
        copied = true;
      } catch {
        // The browser can deny both clipboard methods.
      }
    }
    this.snackBar.open(
      copied ? 'Link copied.' : 'Couldn’t copy the link.',
      undefined,
      { duration: 2500 },
    );
  }
}
