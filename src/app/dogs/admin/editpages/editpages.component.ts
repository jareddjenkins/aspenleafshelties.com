import { DOG_PAGES } from '../dog-pages';
import { Component, OnInit, inject } from '@angular/core';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { DogService } from '../../../dog.service';
import { forkJoin } from 'rxjs';
import { PageAssignment } from '../../../pages';
import { PageListItem } from './pageListItem';
import { Dog } from '../../model/dog';
import { DogpagesService } from 'src/app/dogpages.service';
import { FirestoreAdminDataService } from '../../../firebase/firestore-admin-data.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-editpages',
  templateUrl: './editpages.component.html',
  styleUrls: ['./editpages.component.css'],
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  standalone: true,
})
export class EditpagesComponent implements OnInit {
  private readonly dogpagesService = inject(DogpagesService);
  private readonly dogService = inject(DogService);
  private readonly firestoreAdminDataService = inject(
    FirestoreAdminDataService,
  );
  private readonly router = inject(Router);

  readonly sections = DOG_PAGES;
  readonly pages: Record<string, PageListItem[]> = {};
  readonly dogSearch: Record<string, string> = {};
  doglist: Dog[] = [];

  ngOnInit() {
    const dogs$ = this.dogService.getDogs();
    const pages$ = this.dogpagesService.getDogPages();

    forkJoin([pages$, dogs$]).subscribe((results) => {
      this.doglist = results[1].slice().sort((a, b) =>
        (a.rname ?? '').localeCompare(b.rname ?? '', undefined, {
          sensitivity: 'base',
        }),
      );
      const assignments = results[0].map((item) =>
        this.addDogObjectToPage(item, this.doglist),
      );
      for (const section of this.sections) {
        this.pages[section.value] = assignments.filter(
          (item) => item.pageName === section.value,
        );
      }
    });
  }

  addnewdog(pageName: string) {
    const page = this.pages[pageName];
    if (!page) {
      return;
    }

    const searchValue = this.dogSearch[pageName]?.trim();
    if (!searchValue) {
      return;
    }

    const dog = this.doglist.find((item) => (item.rname ?? '') === searchValue);
    if (!dog) {
      return;
    }

    if (!this.canAssignDogToPage(dog, pageName)) {
      window.alert(this.getPageAssignmentBlockedMessage(dog, pageName));
      return;
    }

    const newpageItem: PageListItem = {
      dog,
      sortId: 0,
      pageName,
      dogId: dog.id,
    };

    if (page.some((item) => item.dogId === dog.id)) {
      this.dogSearch[pageName] = '';
      return;
    }
    page.push(newpageItem);
    this.sortpage(page);
    this.persistpage(pageName, page);
    this.dogSearch[pageName] = '';
  }
  addDogObjectToPage(page: PageAssignment, doglist: Dog[]): PageListItem {
    const filtereddog = doglist.find((d) => {
      return d.id === page.dogId;
    });
    const pageName = this.normalizePageName(page.pageName);
    const newpage: PageListItem = {
      dog: filtereddog,
      sortId: page.sortId,
      pageName,
      dogId: page.dogId,
    };
    return newpage;
  }

  drop(pageName: string, page: PageAssignment[], event: CdkDragDrop<unknown>) {
    moveItemInArray(page, event.previousIndex, event.currentIndex);
    this.sortpage(page);
    this.persistpage(pageName, page);
  }

  removedog(pageName: string, page: PageListItem[], index: number) {
    page.splice(index, 1);
    this.sortpage(page);
    this.persistpage(pageName, page);
  }

  sortpage(page: PageAssignment[]) {
    for (const [index, pageItem] of page.entries()) {
      pageItem.sortId = index;
    }

    page.sort((a, b) => a.sortId - b.sortId);
  }

  persistpage(pageName: string, page: PageAssignment[]) {
    this.firestoreAdminDataService.putPagesByPage(pageName, page).subscribe();
  }

  goToEditDog(dogId: string): void {
    this.router.navigate(['/admin/editdog', dogId]);
  }

  filteredDogs(pageName: string): Dog[] {
    const query = this.dogSearch[pageName]?.trim().toLowerCase() ?? '';
    return this.doglist.filter((dog) => {
      if (!this.canAssignDogToPage(dog, pageName)) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (dog.rname ?? '').toLowerCase().includes(query);
    });
  }

  private normalizePageName(value: string): string {
    return (value ?? '').replace(/\s+/g, '').toLowerCase();
  }

  private canAssignDogToPage(dog: Dog | undefined, pageName: string): boolean {
    if (!dog) {
      return false;
    }

    const normalizedPageName = this.normalizePageName(pageName);
    if (normalizedPageName !== 'boys' && normalizedPageName !== 'girls') {
      return true;
    }

    if (dog.gender !== true && dog.gender !== false) {
      return false;
    }

    return normalizedPageName === 'boys'
      ? dog.gender === true
      : dog.gender === false;
  }

  private getPageAssignmentBlockedMessage(dog: Dog, pageName: string): string {
    const normalizedPageName = this.normalizePageName(pageName);

    if (dog.gender !== true && dog.gender !== false) {
      return 'Set the dog gender before adding it to Boys or Girls.';
    }

    const dogName = dog.rname || dog.cname || 'This dog';
    return normalizedPageName === 'boys'
      ? `${dogName} cannot be added to Boys because the dog is marked Female.`
      : `${dogName} cannot be added to Girls because the dog is marked Male.`;
  }
}
