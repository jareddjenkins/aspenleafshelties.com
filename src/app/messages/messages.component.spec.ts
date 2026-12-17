import { TestBed } from '@angular/core/testing';

import { MessagesComponent } from './messages.component';

describe('MessagesComponent', () => {
  it('clears displayed messages', () => {
    TestBed.configureTestingModule({
      imports: [MessagesComponent],
    });
    const fixture = TestBed.createComponent(MessagesComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentInstance.messageService.add('Test message');
    fixture.detectChanges();
    expect(view.textContent).toContain('Test message');
    view.querySelector('button').click();
    fixture.detectChanges();
    expect(view.textContent).not.toContain('Test message');
  });
});
