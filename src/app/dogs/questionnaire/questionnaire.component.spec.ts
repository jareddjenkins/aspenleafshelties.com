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
});
