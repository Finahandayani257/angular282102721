import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Footer } from '../footer/footer';
import { destroyCharts, initDashboard1 } from '../dashboard-scripts';
import { usePageTheme } from '../page-theme';

@Component({
  imports: [ Header, Sidebar, Footer ],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit, AfterViewInit, OnDestroy {
  private resetTheme?: () => void;

  ngOnInit() {
    this.resetTheme = usePageTheme('dashboard', 'light');
  }

  ngAfterViewInit() {
    initDashboard1();
  }

  ngOnDestroy() {
    destroyCharts();
    this.resetTheme?.();
  }
}