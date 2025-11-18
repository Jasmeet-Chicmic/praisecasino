import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { WalletwithdrawComponent } from './walletwithdraw.component';

describe('WalletwithdrawComponent', () => {
  let component: WalletwithdrawComponent;
  let fixture: ComponentFixture<WalletwithdrawComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ WalletwithdrawComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(WalletwithdrawComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
