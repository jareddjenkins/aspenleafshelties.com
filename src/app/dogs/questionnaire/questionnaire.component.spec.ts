import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { InquirySubmissionService } from '../../firebase/inquiry-submission.service';
import { QuestionnaireComponent } from './questionnaire.component';

describe('QuestionnaireComponent', () => {
  it('requires both acknowledgements before sending an inquiry', () => {
    const submitInquiry = jasmine.createSpy('submitInquiry');
    TestBed.configureTestingModule({
      imports: [QuestionnaireComponent],
      providers: [
        provideRouter([]),
        { provide: InquirySubmissionService, useValue: { submitInquiry } },
      ],
    });
    const component = TestBed.createComponent(
      QuestionnaireComponent,
    ).componentInstance;
    const form = component.questionnaireForm;
    form.patchValue({
      primaryName: 'Example',
      email: 'test@example.com',
      phone: '5550100',
      location: 'Georgia',
    });
    component.submitQuestionnaire();
    expect(component.submissionState).toBe('error');
    expect(submitInquiry).not.toHaveBeenCalled();
    form.controls.returnToBreederAgreement.setValue(true);
    expect(form.invalid).toBeTrue();
    form.controls.breedingContractAcknowledgement.setValue(true);
    expect(form.valid).toBeTrue();
    form.controls.returnToBreederAgreement.setValue(false);
    expect(form.invalid).toBeTrue();
  });

  it('keeps answers in the form and reuses the receipt ID when retrying', async () => {
    const submitInquiry = jasmine.createSpy('submitInquiry');
    TestBed.configureTestingModule({
      imports: [QuestionnaireComponent],
      providers: [
        provideRouter([]),
        { provide: InquirySubmissionService, useValue: { submitInquiry } },
      ],
    });
    spyOn(Storage.prototype, 'getItem').and.returnValue(null);
    spyOn(Storage.prototype, 'setItem');
    const component = TestBed.createComponent(
      QuestionnaireComponent,
    ).componentInstance;
    const later = Date.now() + 5000;
    spyOn(Date, 'now').and.returnValue(later);
    component.questionnaireForm.patchValue({
      primaryName: 'Example',
      email: 'fixture@example.test',
      phone: '5550100',
      location: 'Georgia',
      returnToBreederAgreement: true,
      breedingContractAcknowledgement: true,
    });
    submitInquiry.and.rejectWith(new Error('Temporary failure'));
    await component.submitQuestionnaire();
    expect(component.submissionState).toBe('error');
    expect(component.questionnaireForm.controls.primaryName.value).toBe(
      'Example',
    );
    submitInquiry.and.resolveTo();
    await component.submitQuestionnaire();
    expect(component.submissionState).toBe('success');
    const firstId = submitInquiry.calls.first().args[1];
    expect(firstId).toMatch(/^[a-f0-9]{32}$/);
    expect(submitInquiry.calls.mostRecent().args[1]).toBe(firstId);
  });
});
