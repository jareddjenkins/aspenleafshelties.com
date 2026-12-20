import { TestBed } from '@angular/core/testing';
import { PhotoGalleryComponent } from './photo-gallery.component';

describe('Photo gallery', () => {
  it('swipes between photos while allowing a vertical scroll or a tap on the photo', () => {
    const fixture = TestBed.createComponent(PhotoGalleryComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput(
      'photos',
      ['Portrait', 'In the park'].map((comment) => ({
        id: comment,
        cardUrl: comment,
        detailUrl: comment,
        comment,
      })),
    );
    fixture.detectChanges();
    const photo = view.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="dialog"]',
    );
    function gesture(endX: number, endY: number) {
      const start = new Touch({
        identifier: 1,
        target: photo,
        clientX: 150,
        clientY: 100,
      });
      const end = new Touch({
        identifier: 1,
        target: photo,
        clientX: endX,
        clientY: endY,
      });
      photo.dispatchEvent(new TouchEvent('touchstart', { touches: [start] }));
      const event = new TouchEvent('touchend', {
        changedTouches: [end],
        cancelable: true,
      });
      photo.dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    }
    expect(gesture(145, 100)).toBeFalse();
    expect(gesture(70, 220)).toBeFalse();
    expect(view.querySelector('figcaption')?.textContent).toContain('Portrait');
    expect(gesture(50, 105)).toBeTrue();
    expect(view.querySelector('figcaption')?.textContent).toContain(
      'In the park',
    );
    expect(gesture(230, 105)).toBeTrue();
    expect(view.querySelector('figcaption')?.textContent).toContain('Portrait');
  });

  it('opens the selected photo, cycles in either direction and closes the viewer', () => {
    const fixture = TestBed.createComponent(PhotoGalleryComponent);
    const view: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput(
      'photos',
      ['Portrait', 'Show', 'Park'].map((comment) => ({
        id: comment,
        detailUrl: comment + '-full',
        cardUrl: comment + '-small',
        comment,
      })),
    );
    fixture.detectChanges();
    const click = (selector: string) => {
      view.querySelector<HTMLButtonElement>(selector).click();
      fixture.detectChanges();
    };
    const expectArrowsBesidePhoto = (container: Element) => {
      const image = container.querySelector('img').getBoundingClientRect();
      const previous = container
        .querySelector('[aria-label="Previous photo"]')
        .getBoundingClientRect();
      const next = container
        .querySelector('[aria-label="Next photo"]')
        .getBoundingClientRect();
      expect(previous.right).toBeLessThanOrEqual(image.left);
      expect(next.left).toBeGreaterThanOrEqual(image.right);
    };
    expectArrowsBesidePhoto(view.querySelector('.profile-photo'));
    expect(view.innerText).toContain('Photo 1 of 3');
    click('.profile-photo > button[aria-label="Previous photo"]');
    expect(view.innerText).toContain('Photo 3 of 3');
    expect(view.querySelector('figcaption')?.textContent).toContain('Park');
    click('.profile-photo > button[aria-label="Next photo"]');
    expect(view.innerText).toContain('Photo 1 of 3');
    click('button[aria-label="Show photo 3, Park"]');
    expect(view.innerText).not.toContain('View photo');
    click('button[aria-label="View photo"]');
    const viewer = view.querySelector('dialog');
    expect(viewer.open).toBeTrue();
    expectArrowsBesidePhoto(viewer);
    expect(viewer.innerText).toContain('Photo 3 of 3');
    click('dialog button[aria-label="Next photo"]');
    expect(viewer.innerText).toContain('Portrait');
    expect(viewer.querySelector('img')?.getAttribute('src')).toBe(
      'Portrait-full',
    );
    click('dialog button[aria-label="Previous photo"]');
    expect(viewer.innerText).toContain('Park');
    click('.viewer-toolbar button');
    expect(viewer.open).toBeFalse();
  });

  it('only shows side navigation for multiple photos', () => {
    const fixture = TestBed.createComponent(PhotoGalleryComponent);
    const view: HTMLElement = fixture.nativeElement;
    for (const photos of [
      [],
      [{ id: 'portrait', detailUrl: 'portrait.jpg' }],
    ]) {
      fixture.componentRef.setInput('photos', photos);
      fixture.detectChanges();
      view.querySelector<HTMLButtonElement>('.open-photo')?.click();
      fixture.detectChanges();
      expect(
        view.querySelector('button[aria-label="Previous photo"]'),
      ).toBeNull();
      expect(view.querySelector('button[aria-label="Next photo"]')).toBeNull();
    }
  });
});
