import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AdminAuthService } from '../../auth/admin-auth.service';

import { AdminComponent } from './admin.component';

describe('AdminComponent', () => {
  it('keeps dog management hidden when signed out', () => {
    TestBed.configureTestingModule({
      imports: [AdminComponent],
      providers: [
        provideRouter([]),
        {
          provide: AdminAuthService,
          useValue: { sessionState$: of({ isReady: true, isSignedIn: false }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(AdminComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(view.querySelector('button')).not.toBeNull();
    expect(view.querySelector('app-listdogs')).toBeNull();
  });
});
