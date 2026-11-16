import { AfterViewInit, Component, OnDestroy } from '@angular/core';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import { Footer } from '../footer/footer';
import { destroyCharts, initDashboard3 } from '../dashboard-scripts';

@Component({
  imports: [ Header, Sidebar, Footer ],
  selector: 'app-dashboard3',
  styleUrl: './dashboard3.css',
  templateUrl: './dashboard3.html',
})
export class Dashboard3 implements AfterViewInit, OnDestroy {
  ngAfterViewInit() {
    initDashboard3();
  }

  ngOnDestroy() {
    destroyCharts();
  }
}