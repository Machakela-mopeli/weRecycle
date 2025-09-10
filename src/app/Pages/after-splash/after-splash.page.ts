import { Component } from '@angular/core';
import { Router } from '@angular/router';
@Component({
  selector: 'app-after-splash',
  templateUrl: './after-splash.page.html',
  styleUrls: ['./after-splash.page.scss'],
  standalone: false,
})
export class AfterSplashPage  {

  constructor( private router: Router) { }

  signIn(){
    this.router.navigate(['/login']);
  }
  getStarted(){
    this.router.navigate(['/registration']);
  }
}
