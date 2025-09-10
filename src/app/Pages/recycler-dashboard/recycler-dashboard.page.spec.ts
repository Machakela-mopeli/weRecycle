import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecyclerDashboardPage } from './recycler-dashboard.page';

describe('RecyclerDashboardPage', () => {
  let component: RecyclerDashboardPage;
  let fixture: ComponentFixture<RecyclerDashboardPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(RecyclerDashboardPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
