import { Component, OnDestroy, OnInit, Renderer2 } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [ RouterLink ],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login implements OnInit, OnDestroy {

  constructor(
    private renderer: Renderer2,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.renderer.addClass(document.body, 'login-page');
  }

  ngOnDestroy(): void {
    // kembalikan body seperti semula saat meninggalkan halaman login
    this.renderer.removeClass(document.body, 'login-page');
  }

  signIn(event: Event): void {
    event.preventDefault();
this.router.navigate(['/dashboard']);
  }
}