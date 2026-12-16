import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { AvailableComponent } from './available.component';

describe('AvailableComponent', () => {
  it('keeps each set of resolved dogs with its matching category', () => {
    const data = {
      companionPuppies: [{ id: 'companion' }],
      showPuppies: [{ id: 'show' }],
      adults: [{ id: 'adult' }],
    };
    TestBed.configureTestingModule({
      imports: [AvailableComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { data } } },
      ],
    });

    const { tabs } =
      TestBed.createComponent(AvailableComponent).componentInstance;
    expect(tabs.map(({ label, dogs }) => [label, dogs[0].id])).toEqual([
      ['Companions', 'companion'],
      ['Show', 'show'],
      ['Adults', 'adult'],
    ]);
  });
});
