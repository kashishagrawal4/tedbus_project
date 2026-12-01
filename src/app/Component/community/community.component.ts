import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../../service/api.service';
import { TranslationService } from '../../service/translation.service';

@Component({
  selector: 'app-community',
  templateUrl: './community.component.html',
})
export class CommunityComponent implements OnInit, OnDestroy {
  posts: any[] = [];
  postId: string | null = null;
  filter: any = { type: '', category: '', sort: 'new' };
  draft: any = this.emptyDraft();
  commentText: { [id: string]: string } = {};
  canPost = false;
  message = '';
  busy = false;
  types = ['story', 'tip', 'forum'];
  categories = ['routes', 'destinations', 'advice'];
  private sub?: Subscription;

  constructor(public api: ApiService, private route: ActivatedRoute, private i18n: TranslationService) {}

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe((p) => { this.postId = p.get('id'); this.load(); });
    if (this.api.loggedIn) {
      this.api.get('community/permission').subscribe({ next: (r) => (this.canPost = r.canPost), error: () => {} });
    }
  }
  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  emptyDraft(): any { return { type: 'story', category: 'routes', title: '', body: '', photos: [] }; }
  fail = (e: any) => { this.busy = false; this.message = this.api.message(e); };

  load(): void {
    this.message = '';
    if (this.postId) {
      this.api.get(`community/posts/${this.postId}`).subscribe({
        next: (p) => (this.posts = [p]),
        error: (e) => { this.posts = []; this.fail(e); },
      });
      return;
    }
    const query = new URLSearchParams(this.filter).toString();
    this.api.get(`community/posts?${query}`).subscribe({ next: (list) => (this.posts = list), error: this.fail });
  }

  pickPhotos(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    this.draft.photos = [];
    if (files.length > 3 || files.some((f) => f.size > 500 * 1024 || !/^image\/(jpeg|png|webp)$/.test(f.type))) {
      this.message = this.i18n.t('community.photos');
      input.value = '';
      return;
    }
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => this.draft.photos.push(reader.result as string);
      reader.readAsDataURL(file);
    });
  }

  publish(): void {
    this.busy = true;
    this.api.post('community/posts', this.draft).subscribe({
      next: () => { this.busy = false; this.draft = this.emptyDraft(); this.load(); },
      error: this.fail,
    });
  }

  private requireLogin(): boolean {
    if (!this.api.loggedIn) this.message = this.i18n.t('common.login');
    return this.api.loggedIn;
  }

  private replace = (updated: any) => (this.posts = this.posts.map((p) => (p._id === updated._id ? updated : p)));

  like(post: any): void {
    if (this.requireLogin()) this.api.post(`community/posts/${post._id}/like`).subscribe({ next: this.replace, error: this.fail });
  }

  comment(post: any): void {
    const text = (this.commentText[post._id] || '').trim();
    if (!text || !this.requireLogin()) return;
    this.api.post(`community/posts/${post._id}/comments`, { text }).subscribe({
      next: (p) => { this.commentText[post._id] = ''; this.replace(p); },
      error: this.fail,
    });
  }

  report(post: any, comment?: any): void {
    if (!this.requireLogin()) return;
    const reason = prompt(this.i18n.t('community.reportReason'));
    if (!reason) return;
    const path = `community/posts/${post._id}` + (comment ? `/comments/${comment._id}` : '') + '/report';
    this.api.post(path, { reason }).subscribe({
      next: () => { this.load(); this.message = this.i18n.t('community.reported'); },
      error: this.fail,
    });
  }

  link(post: any): string { return `${location.origin}/community/${post._id}`; }

  shareUrl(network: string, post: any): string {
    const url = encodeURIComponent(this.link(post));
    const text = encodeURIComponent(post.title);
    if (network === 'whatsapp') return `https://wa.me/?text=${text}%20${url}`;
    if (network === 'facebook') return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    return `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
  }

  copy(post: any): void {
    navigator.clipboard?.writeText(this.link(post)).then(
      () => (this.message = this.i18n.t('community.copied')),
      () => (this.message = this.link(post))
    );
  }
}
