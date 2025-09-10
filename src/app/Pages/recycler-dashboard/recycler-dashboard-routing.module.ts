import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { RecyclerDashboardPage } from './recycler-dashboard.page';

const routes: Routes = [
  {
    path: '',
    component: RecyclerDashboardPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class RecyclerDashboardPageRoutingModule {}
