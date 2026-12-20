import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';

import { adminEditorGuard } from '../../auth/admin-editor.guard';
import { AdminComponent } from './admin.component';
import { EditdogComponent } from './editdog/editdog.component';
import { EditpagesComponent } from './editpages/editpages.component';
import { FirestoreAdminDataService } from '../../firebase/firestore-admin-data.service';
import { FirebaseAdminClientService } from '../../firebase/firebase-admin-client.service';

import { LitterReader } from '../../litters/litter-reader.service';
import { newLitter } from '../../litters/litter';
import { FirestorePublicDataService } from '../../firebase/firestore-public-data.service';
import { LitterEditorComponent } from './litters/litter-editor.component';
import { LitterListComponent } from './litters/litter-list.component';
import { LitterWriter } from './litters/litter-writer.service';

const parentOptions = () =>
  firstValueFrom(inject(FirestorePublicDataService).getDogs())
    .then((dogs) => dogs.sort((a, b) => a.rname.localeCompare(b.rname)))
    .catch(() => null);

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    providers: [
      FirebaseAdminClientService,
      FirestoreAdminDataService,
      LitterWriter,
    ],
    component: AdminComponent,
    children: [
      {
        path: 'litters',
        component: LitterListComponent,
        canActivate: [adminEditorGuard],
        resolve: {
          litters: () =>
            inject(LitterReader)
              .list()
              .catch(() => null),
        },
      },
      {
        path: 'litters/new',
        component: LitterEditorComponent,
        canActivate: [adminEditorGuard],
        resolve: {
          litter: () => newLitter(inject(LitterWriter).newId()),
          dogs: parentOptions,
        },
      },
      {
        path: 'litters/:id',
        component: LitterEditorComponent,
        canActivate: [adminEditorGuard],
        resolve: {
          litter: (route: ActivatedRouteSnapshot) =>
            inject(LitterReader)
              .detail(route.params['id'])
              .catch(() => null),
          dogs: parentOptions,
        },
      },
      {
        path: 'pages',
        component: EditpagesComponent,
        canActivate: [adminEditorGuard],
      },
      // A separate route gives New dog a fresh form even when another dog is open.
      {
        path: 'editdog/new',
        component: EditdogComponent,
        canActivate: [adminEditorGuard],
      },
      {
        path: 'editdog/:id',
        component: EditdogComponent,
        canActivate: [adminEditorGuard],
      },
    ],
  },
];
