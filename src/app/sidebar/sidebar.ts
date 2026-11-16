import { Component, HostListener, Input, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  imports: [ RouterModule ],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar implements OnInit {
  @Input() moduleName: string = '';

  dashboardOpen: boolean = false;

  ngOnInit() {
    // otomatis terbuka kalau sedang berada di halaman dashboard
    this.dashboardOpen = this.moduleName.startsWith('dashboard');
  }

  toggleDashboard(event: Event) {
    event.preventDefault();
    this.dashboardOpen = !this.dashboardOpen;
  }

  // Menutup sidebar di layar kecil (mode HP)
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const body = document.body;
    if (!body.classList.contains('sidebar-open')) return;

    const target = event.target as HTMLElement;

    // klik tombol hamburger: biarkan AdminLTE yang mengatur
    if (target.closest('[data-lte-toggle="sidebar"]')) return;

    const link = target.closest('a');
    const insideSidebar = !!target.closest('.app-sidebar');

    // klik di luar sidebar, atau klik menu yang pindah halaman -> tutup
    if (!insideSidebar || (link && link.getAttribute('href') !== '#')) {
      body.classList.remove('sidebar-open');
    }
  }
}