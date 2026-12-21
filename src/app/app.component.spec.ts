import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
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

  it('updates social previews when navigating between profiles and a listing', async () => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          {
            path: 'detail/:id',
            children: [],
            data: { dog: { cname: 'Scout' } },
          },
          {
            path: 'litters/:id',
            children: [],
            data: { litter: { title: 'Spring litter' } },
          },
          { path: 'litters', children: [], data: { title: 'Our litters' } },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const router = TestBed.inject(Router);
    const meta = TestBed.inject(Meta);
    await router.navigateByUrl('/detail/scout');
    expect(meta.getTag('property="og:title"')?.content).toBe(
      'Scout | Aspenleaf Shelties',
    );
    await router.navigateByUrl('/litters/spring');
    expect(meta.getTag('name="twitter:title"')?.content).toBe(
      'Spring litter | Aspenleaf Shelties',
    );
    await router.navigateByUrl('/litters');
    expect(meta.getTag('property="og:title"')?.content).toBe('Our litters');
    expect(meta.getTag('property="og:image"')?.content).toContain(
      '/assets/images/aspenleafshelties.png',
    );
  });
});
