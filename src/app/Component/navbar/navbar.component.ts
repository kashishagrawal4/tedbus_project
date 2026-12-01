
import { Component, OnInit } from '@angular/core';
declare var google: any;

import { CustomerService } from '../../service/customer.service';
import { TranslationService } from '../../service/translation.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent implements OnInit {
signupName: string = '';
signupEmail: string = '';
signupPassword: string = '';
loggedInUser: any = null;
  constructor(
    private router: Router,
    private customerservice: CustomerService,
    private i18n: TranslationService
  ) {}

  isloggedIn: boolean = false;

  showAuthForm: boolean = false;
  authMode: string = 'login';

 ngOnInit(): void {
  const user = sessionStorage.getItem("Loggedinuser");

  if (user && sessionStorage.getItem("tedbus_token")) {
    this.isloggedIn = true;
    this.loggedInUser = JSON.parse(user);
  } else {
    this.isloggedIn = false;
    this.loggedInUser = null;
  }
}

  ngAfterViewInit(): void {
    this.rendergooglebutton();
  }

  private rendergooglebutton(attempt: number = 0): void {
    if (typeof google === 'undefined') {
      if (attempt < 50) {
        setTimeout(() => this.rendergooglebutton(attempt + 1), 200);
      }
      return;
    }

    google.accounts.id.initialize({
      client_id: "920310934205-6ug6dj2j4ovimj5sdipfo4rg5fk7a4od.apps.googleusercontent.com",
      callback: (response: any) => this.handlelogin(response)
    });

    const googlebtn = document.getElementById('google-btn');

    if (googlebtn) {
      google.accounts.id.renderButton(googlebtn, {
        theme: 'outline',
        size: 'medium',
        shape: 'pill',
        width: 150
      });
    }
  }

  // Google Login
  handlelogin(response: any) {
    this.customerservice.googlelogin(response.credential).subscribe({
      next: (result) => {
        this.saveUserSession(result);
      },
      error: (error) => {
        console.error('Google Login failed', error);
        alert('Login failed. Please try again.');
      }
    });
  }

  // Open Login Form
  openLogin() {
    this.authMode = 'login';
    this.showAuthForm = true;
  }

  // Open Signup Form
  openSignup() {
    this.authMode = 'signup';
    this.showAuthForm = true;
  }

  // Close Login / Signup Form
  closeAuthForm() {
    this.showAuthForm = false;
  }

  // Email Login
  emailLogin(email: string, password: string) {
    if (!email || !password) {
      alert('Please enter email and password.');
      return;
    }

    this.customerservice.login(email, password).subscribe({
      next: (result) => {
        this.saveUserSession(result);
      },
      error: (error) => {
        console.error('Login failed', error);
        alert(error.error?.message || 'Invalid email or password.');
      }
    });
  }

  // Email Signup
  emailSignup(name: string, email: string, password: string) {
    if (!name.trim() || !email.trim() || !password) {
      alert('Please fill all fields.');
      return;
    }

    if (password.length < 8) {
      alert('Password must be at least 8 characters.');
      return;
    }

    this.customerservice.signup(name, email, password).subscribe({
      next: (result) => {
        this.saveUserSession(result);
      },
      error: (error) => {
        console.error('Signup failed', error);
        alert(error.error?.message || 'Signup failed. Please try again.');
      }
    });
  }

  // Save Login Session
  private saveUserSession(result: any) {
    sessionStorage.setItem("tedbus_token", result.token);
    sessionStorage.setItem("Loggedinuser", JSON.stringify(result.customer));

    if (result.customer.language) {
      this.i18n.use(result.customer.language);
      window.location.reload();
    } else {
      this.customerservice.savelanguage(this.i18n.language).subscribe({
        next: () => window.location.reload(),
        error: () => window.location.reload()
      });
    }
  }

  handlelogout() {
    if (typeof google !== 'undefined') {
      google.accounts.id.disableAutoSelect();
    }

    sessionStorage.removeItem('Loggedinuser');
    sessionStorage.removeItem('tedbus_token');
    window.location.reload();
  }

  navigate(route: string, section?: string) {
  this.router.navigate([route], {
    queryParams: section ? { section: section } : {}
  });
}
}
