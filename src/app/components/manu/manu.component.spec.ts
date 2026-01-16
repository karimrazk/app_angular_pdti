import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EauComponent } from './manu.component';

describe('EauComponent', () => {
  let component: EauComponent;
  let fixture: ComponentFixture<EauComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EauComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(EauComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
