import { Injectable, inject } from '@angular/core';
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from 'firebase/functions';
import { environment } from '../../environments/environment';
import { PedigreeAncestor } from '../dogs/model/dog';
import { FirebaseAppService } from './firebase-app.service';
import { resolveFirebaseEmulatorHost } from './firebase-web-config';

@Injectable({ providedIn: 'root' })
export class PedigreeImportService {
  private readonly app = inject(FirebaseAppService);
  private preview?: (data: {
    html: string;
  }) => Promise<{ data: PedigreeAncestor[] }>;

  async parse(html: string): Promise<PedigreeAncestor[]> {
    if (!this.preview) {
      const app = this.app.getApp();
      if (!app) {
        throw new Error('Firebase is unavailable.');
      }
      const functions = getFunctions(app);
      const emulator = environment.firebaseEmulators?.functions;
      if (emulator) {
        connectFunctionsEmulator(
          functions,
          resolveFirebaseEmulatorHost(emulator.host),
          emulator.port,
        );
      }
      this.preview = httpsCallable(functions, 'previewPedigree');
    }
    return (await this.preview({ html })).data;
  }
}
