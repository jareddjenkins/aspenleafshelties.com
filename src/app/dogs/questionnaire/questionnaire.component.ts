import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';

import { InquirySubmissionService } from '../../firebase/inquiry-submission.service';

@Component({
  selector: 'app-questionnaire',
  templateUrl: './questionnaire.component.html',
  styleUrls: ['./questionnaire.component.css'],
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  standalone: true,
})
export class QuestionnaireComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly inquirySubmissionService = inject(InquirySubmissionService);

  submissionState: 'idle' | 'submitting' | 'success' | 'error' = 'idle';
  submissionError = '';
  private submissionId?: string;
  private formStartedAt = Date.now();
  private readonly minimumCompletionMs = 4000;
  private readonly repeatSubmissionDelayMs = 120000;

  readonly questionnaireForm = this.formBuilder.nonNullable.group({
    primaryName: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    ],
    email: [
      '',
      [Validators.required, Validators.email, Validators.maxLength(120)],
    ],
    phone: [
      '',
      [Validators.required, Validators.minLength(7), Validators.maxLength(30)],
    ],
    location: [
      '',
      [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    ],
    interest: ['puppy', [Validators.required]],
    sexPreference: ['no-preference', [Validators.required]],
    colorPreference: ['no-preference', [Validators.required]],
    previousSheltieOwnership: ['no', [Validators.required]],
    homeSummary: ['', [Validators.maxLength(600)]],
    returnToBreederAgreement: [false, [Validators.requiredTrue]],
    breedingContractAcknowledgement: [false, [Validators.requiredTrue]],
    website: [''],
  });

  async submitQuestionnaire(): Promise<void> {
    if (this.submissionState === 'submitting') return;
    this.submissionError = '';

    if (this.questionnaireForm.invalid) {
      this.questionnaireForm.markAllAsTouched();
      this.submissionState = 'error';
      this.submissionError =
        'Please complete the required fields and check both acknowledgement boxes before submitting.';
      return;
    }

    const formValue = this.questionnaireForm.getRawValue();
    if (formValue.website.trim()) {
      this.completeSuccessfulSubmission();
      return;
    }

    if (Date.now() - this.formStartedAt < this.minimumCompletionMs) {
      this.submissionError =
        'Please take a moment to review the form before submitting.';
      return;
    }

    if (this.wasRecentlySubmitted()) {
      this.submissionError =
        'Thanks. Please wait a minute or two before sending another questionnaire.';
      return;
    }

    this.submissionState = 'submitting';
    try {
      this.submissionId ??= Array.from(
        crypto.getRandomValues(new Uint8Array(16)),
        (byte) => byte.toString(16).padStart(2, '0'),
      ).join('');
      await this.inquirySubmissionService.submitInquiry(
        formValue,
        this.submissionId,
      );
    } catch (error) {
      this.submissionState = 'error';
      this.submissionError =
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'functions/failed-precondition'
          ? 'We could not confirm delivery. Please contact Aspenleaf directly before sending another questionnaire.'
          : 'Something went wrong while sending your questionnaire. Please try again or email Aspenleaf directly.';
      return;
    }
    this.completeSuccessfulSubmission();
  }

  private completeSuccessfulSubmission() {
    this.submissionId = undefined;
    this.rememberSubmission();
    this.submissionState = 'success';
    this.submissionError = '';
    this.questionnaireForm.reset({
      primaryName: '',
      email: '',
      phone: '',
      location: '',
      interest: 'puppy',
      sexPreference: 'no-preference',
      colorPreference: 'no-preference',
      previousSheltieOwnership: 'no',
      homeSummary: '',
      returnToBreederAgreement: false,
      breedingContractAcknowledgement: false,
      website: '',
    });
    this.formStartedAt = Date.now();
  }

  private rememberSubmission() {
    globalThis.localStorage?.setItem(
      'aspenleaf:lastInquiryAt',
      String(Date.now()),
    );
  }

  private wasRecentlySubmitted(): boolean {
    const rawValue = globalThis.localStorage?.getItem(
      'aspenleaf:lastInquiryAt',
    );
    const lastSubmittedAt = rawValue ? Number(rawValue) : 0;
    return (
      Number.isFinite(lastSubmittedAt) &&
      Date.now() - lastSubmittedAt < this.repeatSubmissionDelayMs
    );
  }

  showError(
    controlName: keyof typeof this.questionnaireForm.controls,
  ): boolean {
    const control = this.questionnaireForm.controls[controlName];
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}
