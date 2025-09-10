import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { RecyclerDashboardPageRoutingModule } from './recycler-dashboard-routing.module';

import { RecyclerDashboardPage } from './recycler-dashboard.page';
import { RegistrationPage } from '../registration/registration.page';
import { LoginPage } from '../login/login.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    RecyclerDashboardPageRoutingModule
  ],
  declarations: [RecyclerDashboardPage],
  providers:[RegistrationPage,LoginPage],

})
export class RecyclerDashboardPageModule {}
