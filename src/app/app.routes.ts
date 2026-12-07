import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Admin } from './admin/admin';
import { Dashboard } from './dashboard/dashboard';
import { Dashboard2 } from './dashboard2/dashboard2';
import { Dashboard3 } from './dashboard3/dashboard3';
import { Mahasiswa } from './mahasiswa/mahasiswa';

export const routes: Routes = [
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    { path: 'login', component: Login },
    { path: 'admin', component: Admin },
    { path: 'dashboard', component: Dashboard },
    { path: 'dashboard2', component: Dashboard2 },
    { path: 'dashboard3', component: Dashboard3 },
    { path: 'mahasiswa', component: Mahasiswa }
];