import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Dog } from '../model/dog';
import { ancestor, branches, pedigreeLink, role } from '../model/pedigree';

const generations = [
  'Parents',
  'Grandparents',
  'Great-grandparents',
  'Great-great-grandparents',
];

// Each ancestor spans the rows of both parents in the next column.
function chartRows() {
  const rows: { position: string; span: number }[][] = [];
  function addBranch(position: string) {
    const span = 2 ** (generations.length - position.length);
    const start = rows.length;
    if (span === 1) {
      rows.push([]);
    } else {
      for (const side of branches) addBranch(position + side.position);
    }
    rows[start].unshift({ position, span });
  }
  for (const side of branches) addBranch(side.position);
  return rows;
}

@Component({
  selector: 'app-pedigree',
  imports: [RouterLink],
  templateUrl: './pedigree.component.html',
  styleUrls: ['./pedigree.component.css'],
})
export class PedigreeComponent {
  @Input({ required: true }) dog: Dog;
  readonly generations = generations;
  readonly rows = chartRows();
  readonly role = role;
  readonly ancestor = ancestor;
  readonly pedigreeLink = pedigreeLink;
}
