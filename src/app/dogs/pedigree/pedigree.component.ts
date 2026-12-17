import { Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Dog } from '../model/dog';
import { ancestor, branches, pedigreeLink, role } from '../model/pedigree';

@Component({
  selector: 'app-pedigree',
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './pedigree.component.html',
  styleUrls: ['./pedigree.component.css'],
})
export class PedigreeComponent {
  @Input({ required: true }) dog: Dog;
  readonly branches = branches;
  readonly role = role;
  readonly ancestor = ancestor;
  readonly pedigreeLink = pedigreeLink;

  hasBranch(position: string): boolean {
    return (
      !!ancestor(this.dog, position).name?.trim() ||
      !!this.dog.ancestors?.some(
        (entry) => entry.position.startsWith(position) && entry.name.trim(),
      )
    );
  }
}
