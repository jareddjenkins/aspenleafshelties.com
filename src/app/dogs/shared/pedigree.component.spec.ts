import { BreakpointObserver } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PedigreeComponent } from './pedigree.component';

describe('PedigreeComponent', () => {
  function render(wide: boolean, count: number) {
    TestBed.configureTestingModule({
      imports: [PedigreeComponent],
      providers: [
        {
          provide: BreakpointObserver,
          useValue: { observe: () => of({ matches: wide }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(PedigreeComponent);
    fixture.componentRef.setInput(
      'ancestors',
      Array.from({ length: count }, (_, i) => ({
        position: i + 2,
        name: 'Dog ' + (i + 2),
        photo: '',
        url: '',
      })),
    );
    fixture.detectChanges();
    const view: HTMLElement = fixture.nativeElement;
    const disclosure = view.querySelector('details')!;
    expect(disclosure.open).toBeFalse();
    expect(view.querySelector('.pedigree-ancestor')).toBeNull();
    disclosure.open = true;
    disclosure.dispatchEvent(new Event('toggle'));
    fixture.detectChanges();
    return { fixture, view };
  }

  it('shows all eight desktop generations with branch identity inherited from the root parent', () => {
    const { view } = render(true, 510);
    const generations = view.querySelectorAll('.pedigree-generation');
    expect(generations.length).toBe(8);
    generations.forEach((section, index) => {
      const sides = Array.from(
        section.querySelectorAll('.pedigree-ancestor'),
        (cell) => cell.getAttribute('data-side'),
      );
      const half = 2 ** index;
      expect(sides).toEqual([
        ...Array(half).fill('Sire'),
        ...Array(half).fill('Dam'),
      ]);
    });
  });

  it('opens and closes mobile branches independently and stops at leaf ancestors', () => {
    const { fixture, view } = render(false, 30);
    const cards = () => view.querySelectorAll('.pedigree-ancestor').length;
    const toggle = (label: string) => {
      view
        .querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!
        .click();
      fixture.detectChanges();
    };
    expect(cards()).toBe(2);
    toggle('Show parents of Dog 2');
    toggle('Show parents of Dog 4');
    toggle('Show parents of Dog 8');
    expect(cards()).toBe(8);
    expect(
      view.querySelector('button[aria-label="Show parents of Dog 16"]'),
    ).toBeNull();
    toggle('Show parents of Dog 3');
    toggle('Hide parents of Dog 2');
    expect(cards()).toBe(4);
    expect(
      view
        .querySelector('button[aria-label="Hide parents of Dog 3"]')
        ?.getAttribute('aria-expanded'),
    ).toBe('true');
  });
});
