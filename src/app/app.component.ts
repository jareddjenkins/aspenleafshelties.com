import { DOCUMENT } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { filter } from 'rxjs/operators';

import {
  dogPreview,
  litterPreview,
  siteOrigin,
  socialMetadata,
} from '../../functions/shared/profile-preview';
import { FooterComponent } from './footer/footer.component';
import { TopnavComponent } from './topnav/topnav.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  imports: [RouterOutlet, TopnavComponent, FooterComponent],
  standalone: true,
})
export class AppComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  private readonly siteName = 'Aspenleaf Shelties';
  private readonly siteUrl = siteOrigin;
  private readonly defaultSocialImage = `${this.siteUrl}/assets/images/aspenleafshelties.png`;
  isAdminRoute = false;

  constructor() {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.isAdminRoute = this.router.url.startsWith('/admin');
        this.updateSeoTags();
      });

    this.isAdminRoute = this.router.url.startsWith('/admin');
  }

  ngOnInit(): void {
    if (this.router.navigated) this.updateSeoTags();
  }

  private updateSeoTags() {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }

    const data = route.pathFromRoot.reduce(
      (mergedData, currentRoute) => ({
        ...mergedData,
        ...currentRoute.snapshot.data,
      }),
      {},
    );
    const snapshot = route.snapshot;
    const id = snapshot.paramMap.get('id');
    const photo = snapshot.queryParamMap.get('photo');
    const profile =
      !this.isAdminRoute && id && data['dog']
        ? dogPreview(id, data['dog'], photo)
        : !this.isAdminRoute && id && data['litter']
          ? litterPreview(id, data['litter'], photo)
          : null;
    const title = profile?.title || data['title'] || this.siteName;
    const description =
      profile?.description ||
      data['description'] ||
      'Aspenleaf Shelties is a small Shetland Sheepdog breeder in Dewy Rose, Georgia.';
    const robots = data['robots'] || 'index, follow';
    const rawUrl = new URL(this.router.url, this.siteUrl);
    rawUrl.search = '';
    rawUrl.hash = '';
    const url = profile?.canonical || rawUrl.toString();
    const socialImage = new URL(
      profile?.image || data['socialImage'] || this.defaultSocialImage,
      this.siteUrl,
    ).toString();

    this.titleService.setTitle(title);
    this.meta.updateTag({ name: 'robots', content: robots });
    const metadata = socialMetadata({
      title,
      description,
      image: socialImage,
      type: profile?.type || 'website',
      shareUrl: profile?.shareUrl || url,
    });
    for (const [key, content] of Object.entries(metadata)) {
      const attribute = key.startsWith('og:') ? 'property' : 'name';
      this.meta.updateTag({ [attribute]: key, content });
    }
    this.upsertCanonical(url);
  }

  private upsertCanonical(url: string) {
    let canonical = this.document.querySelector(
      'link[rel="canonical"]',
    ) as HTMLLinkElement | null;
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      this.document.head.appendChild(canonical);
    }

    canonical.setAttribute('href', url);
  }
}
