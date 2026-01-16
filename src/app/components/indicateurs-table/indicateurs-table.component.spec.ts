import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IndicateursTableComponent } from './indicateurs-table.component';

describe('IndicateursTableComponent', () => {
  let component: IndicateursTableComponent;
  let fixture: ComponentFixture<IndicateursTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IndicateursTableComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IndicateursTableComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
