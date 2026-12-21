import { Injectable, inject } from '@angular/core';
import {
  connectFunctionsEmulator,
  getFunctions,
  httpsCallable,
} from 'firebase/functions';
import { environment } from '../../environments/environment';
import { FirebaseAppService } from './firebase-app.service';
import { resolveFirebaseEmulatorHost } from './firebase-web-config';

export interface InquirySubmissionInput {
  primaryName: string;
  email: string;
  phone: string;
  location: string;
  interest: string;
  sexPreference: string;
  colorPreference: string;
  previousSheltieOwnership: string;
  homeSummary: string;
  returnToBreederAgreement: boolean;
  breedingContractAcknowledgement: boolean;
  website: string;
}

@Injectable({ providedIn: 'root' })
export class InquirySubmissionService {
  private readonly app = inject(FirebaseAppService);
  private send?: (
    data: InquirySubmissionInput & { id: string },
  ) => Promise<unknown>;

  async submitInquiry(
    input: InquirySubmissionInput,
    id: string,
  ): Promise<void> {
    if (!this.send) {
      const app = this.app.getApp();
      if (!app) throw new Error('Firebase is unavailable.');
      const functions = getFunctions(app, 'us-central1');
      const emulator = environment.firebaseEmulators?.functions;
      if (emulator) {
        connectFunctionsEmulator(
          functions,
          resolveFirebaseEmulatorHost(emulator.host),
          emulator.port,
        );
      }
      this.send = httpsCallable(functions, 'submitInquiry');
    }
    await this.send({ ...input, id });
  }
}
