import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { PedigreeAncestor } from '../model/dog';

@Component({
  imports: [NgTemplateOutlet, MatButtonModule],
  selector: 'app-pedigree',
  templateUrl: './pedigree.component.html',
  styleUrl: './pedigree.component.css',
})
export class PedigreeComponent {
  readonly ancestors = input.required<PedigreeAncestor[]>();
  readonly expanded = input(false);
  readonly opened = linkedSignal(() => this.expanded());
  readonly wide = toSignal(
    inject(BreakpointObserver).observe('(min-width: 48rem)'),
  );
  readonly byPosition = computed(
    () => new Map(this.ancestors().map((dog) => [dog.position, dog])),
  );
  readonly branches = linkedSignal(() => {
    this.ancestors();
    return new Set<number>();
  });

  toggleParents(position: number): void {
    this.branches.update((current) => {
      const next = new Set(current);
      if (next.has(position)) {
        next.delete(position);
      } else {
        next.add(position);
      }
      return next;
    });
  }

  readonly generations = computed(() => {
    const labels = [
      'Parents',
      'Grandparents',
      'Great-grandparents',
      'Fourth generation',
      'Fifth generation',
      'Sixth generation',
      'Seventh generation',
      'Eighth generation',
    ];
    const depth = Math.log2(this.ancestors().length + 2) - 1;
    return labels.slice(0, depth).map((label, column) => {
      const first = 2 << column;
      const span = 2 ** (depth - column - 1);
      return {
        label,
        column: column + 1,
        ancestors: this.ancestors()
          .filter(({ position }) => position >= first && position < first * 2)
          .map((ancestor) => ({
            ...ancestor,
            row: 2 + (ancestor.position - first) * span,
            span,
            side: ancestor.position < first * 1.5 ? 'Sire' : 'Dam',
          })),
      };
    });
  });
}
