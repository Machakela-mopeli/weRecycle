import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AfterSplashPage } from './after-splash.page';

describe('AfterSplashPage', () => {
  let component: AfterSplashPage;
  let fixture: ComponentFixture<AfterSplashPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AfterSplashPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
