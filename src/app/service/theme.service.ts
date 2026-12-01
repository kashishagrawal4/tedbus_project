import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  dark = document.documentElement.classList.contains('dark'); // set early by index.html

  toggle(): void {
    this.dark = !this.dark;
    document.documentElement.classList.toggle('dark', this.dark);
    try { localStorage.setItem('tedbus_theme', this.dark ? 'dark' : 'light'); } catch {}
  }
}
