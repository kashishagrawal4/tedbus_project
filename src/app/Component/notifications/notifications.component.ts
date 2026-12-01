import { Component, OnDestroy, OnInit } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { TranslationService } from '../../service/translation.service';

@Component({
  selector: 'app-notifications',
  template: `
    <div class="max-w-3xl mx-auto p-4">
      <p *ngIf="!api.loggedIn">{{ 'common.login' | t }}</p>
      <ng-container *ngIf="api.loggedIn">
        <h1 class="text-2xl font-bold mb-2">{{ 'notify.preferences' | t }}</h1>
        <div *ngIf="preferences" class="border rounded p-3 mb-4">
          <label *ngFor="let key of keys" class="block py-1">
            <input type="checkbox" [checked]="preferences[key]" (change)="toggle(key, $any($event.target))" />
            {{ 'notify.' + key | t }}
          </label>
        </div>
        <p *ngIf="message" class="my-2 p-2 border rounded" role="status">{{ message }}</p>
        <h2 class="text-xl font-semibold mb-2">{{ 'notify.history' | t }}</h2>
        <p *ngIf="!items.length">{{ 'notify.empty' | t }}</p>
        <div *ngFor="let n of items" class="border rounded p-3 mb-2" [class.font-semibold]="!n.readAt">
          <div>{{ n.title }} <span class="text-sm text-gray-500">{{ n.createdAt | date: 'medium' }}</span></div>
          <p>{{ n.message }}</p>
          <div class="text-sm text-gray-500" *ngFor="let d of n.deliveries">
            {{ d.channel }}: {{ d.status | tv: 'status' }} · {{ 'notify.attempts' | t }}: {{ d.attempts }}
            <span *ngIf="d.lastError">· {{ d.lastError }}</span>
          </div>
          <button type="button" class="underline text-sm" *ngIf="!n.readAt" (click)="read(n)">{{ 'notify.markRead' | t }}</button>
        </div>
      </ng-container>
    </div>`,
})
export class NotificationsComponent implements OnInit, OnDestroy {
  keys = ['email', 'push', 'reminders', 'promotions'];
  preferences: any = null;
  items: any[] = [];
  message = '';
  private vapidKey: string | null = null;
  private timer: any;
  constructor(public api: ApiService, private i18n: TranslationService) {}

  ngOnInit(): void {
    if (!this.api.loggedIn) return;
    this.api.get('notifications/preferences').subscribe({
      next: (r) => { this.preferences = r.preferences; this.vapidKey = r.vapidPublicKey; },
      error: this.fail,
    });
    this.load();
    this.timer = setInterval(() => this.load(), 30000);
  }
  ngOnDestroy(): void { clearInterval(this.timer); }

  fail = (e: any) => (this.message = this.api.message(e));
  load(): void { this.api.get('notifications').subscribe({ next: (r) => (this.items = r), error: this.fail }); }
  read(n: any): void { this.api.post(`notifications/${n._id}/read`).subscribe({ next: () => this.load(), error: this.fail }); }

  async toggle(key: string, box: HTMLInputElement): Promise<void> {
    const value = box.checked;
    if (key === 'push' && value) {
      try { await this.subscribePush(); } catch {
        box.checked = false;
        this.message = this.i18n.t('notify.pushUnavailable');
        return;
      }
    }
    this.api.put('notifications/preferences', { [key]: value }).subscribe({
      next: (p) => { this.preferences = p; this.message = this.i18n.t('common.saved'); },
      error: (e) => { box.checked = !value; this.fail(e); },
    });
  }

  private async subscribePush(): Promise<void> {
    if (!this.vapidKey || !('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('no push');
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied');
    await navigator.serviceWorker.register('/push-sw.js');
    const registration = await navigator.serviceWorker.ready;
    const base64 = (this.vapidKey + '='.repeat((4 - (this.vapidKey.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
    });
    await new Promise((resolve, reject) =>
      this.api.post('notifications/subscribe', subscription.toJSON()).subscribe({ next: resolve, error: reject })
    );
  }
}
