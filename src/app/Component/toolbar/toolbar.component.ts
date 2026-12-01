import { Component } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { ThemeService } from '../../service/theme.service';
import { TranslationService } from '../../service/translation.service';

@Component({
  selector: 'app-toolbar',
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2 px-4 md:px-14 py-2 border-b border-gray-200 bg-white text-sm">
      <div class="flex flex-wrap gap-4">
        <a routerLink="/" class="font-semibold">Home</a>
        <a routerLink="/community">{{ 'nav.community' | t }}</a>
        <a routerLink="/planner">{{ 'nav.planner' | t }}</a>
        <a routerLink="/notifications" *ngIf="api.loggedIn">{{ 'nav.notifications' | t }}</a>
        <a routerLink="/admin" *ngIf="api.loggedIn && api.user?.isAdmin">{{ 'nav.moderation' | t }}</a>
      </div>
      <div class="flex items-center gap-3">
        <label>{{ 'nav.language' | t }}:
          <select class="border rounded px-1" [ngModel]="i18n.language" (ngModelChange)="changeLanguage($event)">
            <option *ngFor="let l of i18n.languages" [value]="l.code">{{ l.label }}</option>
          </select>
        </label>
        <button type="button" class="border rounded px-3 py-1" (click)="theme.toggle()" [attr.aria-pressed]="theme.dark">
          {{ theme.dark ? '☀️ ' + ('nav.light' | t) : '🌙 ' + ('nav.dark' | t) }}
        </button>
      </div>
    </div>`,
})
export class ToolbarComponent {
  constructor(public api: ApiService, public theme: ThemeService, public i18n: TranslationService) {}

  changeLanguage(code: string): void {
    this.i18n.use(code);
    if (this.api.loggedIn) this.api.put('me/language', { language: code }).subscribe({ error: () => {} });
  }
}
