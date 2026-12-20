import { bootstrapApplication } from '@angular/platform-browser';

import { appConfig, hydratedAppConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// The same browser bundle can receive either a prerendered root or an empty shell.
const config = document.querySelector('app-root[ngh]')
  ? hydratedAppConfig
  : appConfig;

bootstrapApplication(AppComponent, config).catch((err) => console.error(err));
