import { Component, computed, input, linkedSignal } from '@angular/core';
import { PedigreeAncestor } from '../model/dog';

@Component({
  selector: 'app-pedigree',
  templateUrl: './pedigree.component.html',
  styleUrl: './pedigree.component.css',
})
export class PedigreeComponent {
  readonly ancestors = input.required<PedigreeAncestor[]>();
  readonly expanded = input(false);
  readonly opened = linkedSignal(() => this.expanded());
  readonly generations = computed(() => {
    const labels = [
      'Parents',
      'Grandparents',
      'Great-grandparents',
      'Fourth generation',
    ];
    return labels.map((label, column) => {
      const first = 2 << column;
      const span = 8 >> column;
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
