import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ApiService } from '../../service/api.service';
import { TranslationService } from '../../service/translation.service';
import { loadLeaflet } from '../../service/leaflet.loader';

interface Stop { query: string; results: any[]; place: any; }
const emptyStop = (): Stop => ({ query: '', results: [], place: null });

@Component({
  selector: 'app-route-planner',
  templateUrl: './route-planner.component.html',
})
export class RoutePlannerComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('map') mapElement!: ElementRef<HTMLElement>;
  stops: Stop[] = [emptyStop(), emptyStop()];
  routes: any[] = [];
  selected: any = null;
  saved: any[] = [];
  routeName = '';
  sortBy = 'durationMin';
  trafficAvailable = false;
  provider = '';
  updatedAt: Date | null = null;
  message = '';
  loading = false;
  private points: any[] = [];
  private L: any;
  private map: any;
  private layer: any;
  private timer: any;
  private destroyed = false;

  constructor(public api: ApiService, private i18n: TranslationService) {}

  ngOnInit(): void { this.loadSaved(); }

  ngAfterViewInit(): void {
    loadLeaflet().then((L) => {
      if (this.destroyed) return;
      this.L = L;
      this.map = L.map(this.mapElement.nativeElement).setView([22.97, 78.65], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
      this.layer = L.layerGroup().addTo(this.map);
      this.draw();
    }).catch((e) => (this.message = e.message));
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearInterval(this.timer);
    this.map?.remove();
  }

  fail = (e: any) => { this.loading = false; this.message = this.api.message(e); };

  search(stop: Stop): void {
    stop.place = null;
    this.api.get(`planner/geocode?q=${encodeURIComponent(stop.query)}&lang=${this.i18n.language}`).subscribe({
      next: (r) => (stop.results = r), error: this.fail,
    });
  }
  choose(stop: Stop, place: any): void { stop.place = place; stop.query = place.name; stop.results = []; }
  addStop(): void { if (this.stops.length < 10) this.stops.splice(this.stops.length - 1, 0, emptyStop()); }
  removeStop(index: number): void { this.stops.splice(index, 1); }

  find(): void {
    if (this.stops.some((s) => !s.place)) { this.message = this.i18n.t('planner.choose'); return; }
    this.points = this.stops.map((s) => ({ name: s.place.name, lat: s.place.lat, lon: s.place.lon }));
    this.fetch(false);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.fetch(true), 3 * 60 * 1000);
  }

  private fetch(isUpdate: boolean): void {
    this.loading = !isUpdate;
    if (!isUpdate) this.message = '';
    const requested = this.points;
    this.api.post('planner/directions', { points: requested }).subscribe({
      next: (r) => {
        if (requested !== this.points) return; // an older request
        const before = this.routes.length ? Math.min(...this.routes.map((x) => x.durationMin)) : null;
        this.loading = false;
        this.trafficAvailable = r.trafficAvailable;
        this.provider = r.provider;
        this.routes = r.routes.map((x: any, i: number) => ({ ...x, number: i + 1 }));
        this.sort();
        const previousNumber = isUpdate ? this.selected?.number : null;
        this.selected = this.routes.find((x) => x.number === previousNumber) || this.routes[0];
        this.updatedAt = new Date();
        const after = Math.min(...this.routes.map((x) => x.durationMin));
        if (isUpdate && before !== null && Math.abs(after - before) >= 5) this.message = this.i18n.t('planner.changed');
        this.draw();
      },
      error: this.fail,
    });
  }

  sort(): void { this.routes.sort((a, b) => (a[this.sortBy] ?? 0) - (b[this.sortBy] ?? 0)); }
  select(route: any): void { this.selected = route; this.draw(); }

  private draw(): void {
    if (!this.layer || !this.selected) return;
    this.layer.clearLayers();
    // Selected route is drawn last so it stays on top.
    [...this.routes].sort((a) => (a === this.selected ? 1 : -1)).forEach((r) => {
      const active = r === this.selected;
      const colors: any = { low: '#16a34a', moderate: '#f59e0b', heavy: '#dc2626' };
      this.L.polyline(r.path, { color: active ? colors[r.congestion] || '#2563eb' : '#9ca3af', weight: active ? 6 : 4 })
        .on('click', () => this.select(r)).addTo(this.layer);
    });
    this.points.forEach((p, i) => {
      const label = document.createElement('span'); // textContent prevents HTML injection
      label.textContent = `${i + 1}. ${p.name}`;
      this.L.circleMarker([p.lat, p.lon], { radius: 7 }).bindTooltip(label).addTo(this.layer);
    });
    this.map.fitBounds(this.selected.path, { padding: [20, 20] });
  }

  loadSaved(): void {
    if (this.api.loggedIn) this.api.get('planner/saved').subscribe({ next: (r) => (this.saved = r), error: this.fail });
  }
  save(): void {
    this.api.post('planner/saved', { name: this.routeName.trim(), points: this.points }).subscribe({
      next: () => { this.routeName = ''; this.message = this.i18n.t('common.saved'); this.loadSaved(); },
      error: this.fail,
    });
  }
  openSaved(item: any): void {
    this.stops = item.points.map((p: any) => ({ query: p.name, results: [], place: p }));
    this.api.post(`planner/saved/${item._id}/use`).subscribe({ next: () => this.loadSaved(), error: this.fail });
    this.routes = [];
    this.find();
  }
  setAlerts(item: any, on: boolean): void {
    this.api.put(`planner/saved/${item._id}/alerts`, { alerts: on }).subscribe({ next: () => (item.alerts = on), error: this.fail });
  }
  remove(item: any): void {
    this.api.delete(`planner/saved/${item._id}`).subscribe({ next: () => this.loadSaved(), error: this.fail });
  }
}
