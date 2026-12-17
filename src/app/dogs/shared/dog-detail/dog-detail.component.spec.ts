import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { DogDetailComponent } from './dog-detail.component';

describe('DogDetailComponent', () => {
  it('updates the profile and return link when following a pedigree link', async () => {
    const profiles = {
      scout: {
        cname: 'Scout',
        gender: false,
        sireName: 'Finn',
        sireId: 'finn',
        ancestors: [
          { position: 'ss', name: 'Paternal grandsire' },
          { position: 'ssss', name: 'First ancestor' },
          { position: 'dddd', name: 'Last ancestor' },
        ],
      },
      finn: { cname: 'Finn', gender: true },
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'detail/:id',
            component: DogDetailComponent,
            resolve: {
              dog: (route: ActivatedRouteSnapshot) =>
                profiles[route.params['id']],
            },
          },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create('/detail/scout');
    const view = harness.routeNativeElement;
    expect(view.querySelector('a')?.getAttribute('href')).toBe(
      '/our-shelties?tab=girls',
    );
    expect(view.querySelector('app-pedigree a')?.getAttribute('href')).toBe(
      '/detail/finn',
    );
    expect(view.textContent.match(/Paternal grandsire/g)?.length).toBe(1);
    const table = view.querySelector('app-pedigree table') as HTMLTableElement;
    const rows = table.tBodies[0].rows;
    expect(rows.length).toBe(16);
    expect(Array.from(rows[0].cells, (cell) => cell.rowSpan)).toEqual([
      8, 4, 2, 1,
    ]);
    expect(rows[0].cells[3].textContent).toContain('First ancestor');
    expect(rows[15].cells[0].textContent).toContain('Last ancestor');
    await harness.navigateByUrl('/detail/finn');
    expect(view.querySelector('h1')?.textContent.trim()).toBe('Finn');
    expect(view.querySelector('a')?.getAttribute('href')).toBe('/our-shelties');
    expect(view.querySelector('app-pedigree')).toBeNull();
  });
});
