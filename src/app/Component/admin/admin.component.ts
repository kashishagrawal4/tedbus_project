import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../service/api.service';

@Component({
  selector: 'app-admin',
  template: `
    <div class="max-w-3xl mx-auto p-4">
      <p *ngIf="!api.loggedIn || !api.user?.isAdmin">Moderators only.</p>
      <ng-container *ngIf="api.loggedIn && api.user?.isAdmin">
        <p *ngIf="message" class="my-2 p-2 border rounded" role="status">{{ message }}</p>
        <h1 class="text-2xl font-bold mb-2">Reported content</h1>
        <p *ngIf="!items.length">Nothing to review.</p>
        <div *ngFor="let item of items" class="border rounded p-3 mb-2">
          <b>{{ item.kind }}</b> ({{ item.status }})
          <p class="whitespace-pre-line">{{ item.text }}</p>
          <img *ngFor="let p of item.photos" [src]="p" alt="" class="h-24 inline-block mr-2" />
          <p class="text-sm">Reasons: {{ item.reasons.join('; ') }}</p>
          <button type="button" class="border rounded px-3 mr-2" (click)="moderate(item, 'approve')">Approve</button>
          <button type="button" class="border rounded px-3 text-red-500" (click)="moderate(item, 'remove')">Remove</button>
        </div>

        <h2 class="text-xl font-semibold mt-6">Verify user</h2>
        <input class="border rounded p-2 mr-2" [(ngModel)]="email" placeholder="User email" />
        <button type="button" class="border rounded px-3 py-2 mr-2" (click)="verify(true)">Verify</button>
        <button type="button" class="border rounded px-3 py-2" (click)="verify(false)">Unverify</button>

        <h2 class="text-xl font-semibold mt-6">Send promotional offer</h2>
        <input class="border rounded p-2 w-full mb-2" [(ngModel)]="promo.title" placeholder="Title" />
        <textarea class="border rounded p-2 w-full mb-2" [(ngModel)]="promo.message" placeholder="Message"></textarea>
        <button type="button" class="border rounded px-3 py-2" (click)="sendPromo()">Send to opted-in users</button>

        <h2 class="text-xl font-semibold mt-6">Change a booking schedule</h2>
        <input class="border rounded p-2 mr-2" [(ngModel)]="change.id" placeholder="Booking ID" />
        <input class="border rounded p-2 mr-2" type="date" [(ngModel)]="change.date" />
        <input class="border rounded p-2 mr-2 w-24" type="number" min="0" max="23" [(ngModel)]="change.time" placeholder="Hour" />
        <button type="button" class="border rounded px-3 py-2" (click)="reschedule()">Update and notify</button>
      </ng-container>
    </div>`,
})
export class AdminComponent implements OnInit {
  items: any[] = [];
  email = '';
  promo = { title: '', message: '' };
  change: any = { id: '', date: '', time: null };
  message = '';
  constructor(public api: ApiService) {}

  ngOnInit(): void { if (this.api.loggedIn && this.api.user?.isAdmin) this.load(); }
  fail = (e: any) => (this.message = this.api.message(e));
  load(): void { this.api.get('admin/moderation').subscribe({ next: (r) => (this.items = r), error: this.fail }); }
  moderate(item: any, action: string): void {
    this.api.post('admin/moderation', { ...item, action }).subscribe({ next: () => this.load(), error: this.fail });
  }
  verify(verified: boolean): void {
    this.api.post('admin/verify-user', { email: this.email, verified }).subscribe({ next: () => (this.message = 'User updated'), error: this.fail });
  }
  sendPromo(): void {
    this.api.post('admin/promotions', this.promo).subscribe({
      next: (r) => { this.message = `Queued for ${r.queued} users`; this.promo = { title: '', message: '' }; },
      error: this.fail,
    });
  }
  reschedule(): void {
    this.api.patch(`booking/${this.change.id.trim()}/schedule`, this.change).subscribe({
      next: () => (this.message = 'Schedule updated'), error: this.fail,
    });
  }
}
