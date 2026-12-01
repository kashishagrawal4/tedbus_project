import { Component, Input, OnInit } from '@angular/core';
import { ApiService } from '../../service/api.service';

@Component({
  selector: 'app-bus-reviews',
  template: `
    <div class="text-sm">
      <button type="button" class="underline" (click)="open = !open">
        ⭐ {{ data.count ? data.average + ' / 5' : '–' }} · {{ data.count }} {{ 'review.title' | t }}
      </button>
      <div *ngIf="open" class="mt-2 max-h-64 overflow-auto">
        <p *ngIf="!data.count">{{ 'review.none' | t }}</p>
        <div *ngFor="let r of data.recent" class="border rounded p-2 mb-2" [class.trusted-review]="r.trusted">
          <b>{{ r.customerName }}</b> · {{ r.rating }}★ · {{ r.createdAt | date: 'mediumDate' }}
          <span *ngIf="r.verifiedTraveller" class="ml-2 text-green-600">✔ {{ 'review.verified' | t }}</span>
          <span *ngIf="r.trusted" class="ml-2 font-semibold">🏅 {{ 'profile.trusted' | t }}</span>
          <p class="whitespace-pre-line">{{ r.text }}</p>
          <button type="button" class="mr-3 underline" (click)="act(r, 'helpful')">👍 {{ 'review.helpful' | t }} ({{ r.helpful }})</button>
          <button type="button" class="underline" (click)="report(r)">{{ 'community.report' | t }}</button>
        </div>
        <p class="text-red-500">{{ error }}</p>
      </div>
    </div>`,
  styles: [`.trusted-review { border-color: #d4a017; border-width: 2px; }`],
})
export class BusReviewsComponent implements OnInit {
  @Input() busid = '';
  data: any = { average: 0, count: 0, recent: [] };
  open = false;
  error = '';
  constructor(private api: ApiService) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.api.get(`reviews/bus/${this.busid}`).subscribe({ next: (d) => (this.data = d), error: () => {} });
  }

  act(review: any, action: string, body: any = {}): void {
    if (!this.api.loggedIn) { this.error = 'Please login to continue.'; return; }
    this.api.post(`reviews/${review._id}/${action}`, body).subscribe({
      next: () => { this.error = ''; this.load(); },
      error: (e) => (this.error = this.api.message(e)),
    });
  }

  report(review: any): void {
    const reason = prompt('Why are you reporting this?');
    if (reason) this.act(review, 'report', { reason });
  }
}
