
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  constructor(private api: ApiService) { }

  googlelogin(credential: string): Observable<any> {
    return this.api.post('auth/google', { credential });
  }

  signup(name: string, email: string, password: string): Observable<any> {
    return this.api.post('auth/signup', { name, email, password });
  }

  login(email: string, password: string): Observable<any> {
    return this.api.post('auth/login', { email, password });
  }

  savelanguage(language: string): Observable<any> {
    return this.api.put('me/language', { language });
  }
}
