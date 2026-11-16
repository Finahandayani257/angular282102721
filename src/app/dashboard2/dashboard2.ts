import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Footer } from '../footer/footer';
import { destroyCharts, initDashboard2 } from '../dashboard-scripts';
import { usePageTheme } from '../page-theme';

@Component({
  imports: [ Header, Sidebar, Footer ],
  selector: 'app-dashboard2',
  styleUrl: './dashboard2.css',
  templateUrl: './dashboard2.html',
})
export class Dashboard2 implements OnInit, AfterViewInit, OnDestroy {
  private resetTheme?: () => void;

  ngOnInit() {

    this.resetTheme = usePageTheme('dashboard2', 'dark');
  }

  ngAfterViewInit() {
    initDashboard2();
  }

  ngOnDestroy() {
    destroyCharts();
    this.resetTheme?.();
  }
}