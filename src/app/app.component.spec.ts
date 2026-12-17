import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  it('uses the route title and hides public navigation in admin', async () => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'admin', children: [], data: { title: 'Admin' } },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(view.querySelector('app-topnav')).not.toBeNull();
    expect(view.querySelector('app-footer')).not.toBeNull();
    await TestBed.inject(Router).navigateByUrl('/admin');
    fixture.detectChanges();
    expect(TestBed.inject(Title).getTitle()).toBe('Admin');
    expect(view.querySelector('app-topnav, app-footer')).toBeNull();
    expect(view.querySelector('main.admin-route')).not.toBeNull();
  });
});
