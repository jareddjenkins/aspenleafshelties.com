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
        <button matButton type="button" (click)="share()">
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2" />
          </svg>
          Share
        </button>
      }
    </div>
    @if (
      result && result.photoId === selection.id && result.title === pageTitle
    ) {
      @if (result.copied) {
        <p role="status">Link copied.</p>
      } @else {
        <label
          >Copy page link
          <input
            #link
            readonly
            [value]="result.url"
            (click)="link.select()"
            (focus)="link.select()"
          />
        </label>
      }
    }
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
        margin-inline-end: 0.25rem;
      }
      label,
      p {
        display: block;
        margin: 0.25rem 0 0 auto;
        width: fit-content;
        max-width: 100%;
        font: var(--mat-sys-body-small);
      }
      input {
        display: block;
        width: min(100%, 28rem);
        padding: 0.5rem;
      }
    `,
  ],
})
export class DetailShareComponent {
  @Input() pageTitle?: string;
  protected readonly selection = inject(PhotoSelection);
  protected result?: {
    photoId: string | null;
    title: string;
    copied: boolean;
    url: string;
  };

  async share(): Promise<void> {
    const title = this.pageTitle;
    if (!title) return;
    const photoId = this.selection.id;
    const url = new URL(window.location.pathname, window.location.origin);
    if (photoId) url.searchParams.set('photo', photoId);
    this.result = undefined;
    if (navigator.share) {
      try {
        await navigator.share({ title, url: url.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    let copied = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url.href);
        copied = true;
      }
    } catch {
      // Provide a selectable URL if the browser denies clipboard access.
    }
    this.result = { title, photoId, copied, url: url.href };
  }
}
