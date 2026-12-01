import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { url } from '../config';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}
  get(path: string): Observable<any> { return this.http.get(url + path); }
  post(path: string, body: unknown = {}): Observable<any> { return this.http.post(url + path, body); }
  put(path: string, body: unknown): Observable<any> { return this.http.put(url + path, body); }
  patch(path: string, body: unknown): Observable<any> { return this.http.patch(url + path, body); }
  delete(path: string): Observable<any> { return this.http.delete(url + path); }

  get user(): any {
    try { return JSON.parse(sessionStorage.getItem('Loggedinuser') || 'null'); } catch { return null; }
  }
  get loggedIn(): boolean { return !!sessionStorage.getItem('tedbus_token') && !!this.user; }
  message(err: any): string { return err?.error?.error || 'Something went wrong. Is the server running?'; }
}
