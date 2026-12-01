import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { url } from '../config';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = sessionStorage.getItem('tedbus_token');
    if (!token || !req.url.startsWith(url)) return next.handle(req);
    return next.handle(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
      tap({
        error: (err: HttpErrorResponse) => {
          if (err.status === 401) {
            sessionStorage.removeItem('tedbus_token');
            sessionStorage.removeItem('Loggedinuser');
          }
        },
      })
    );
  }
}
