import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { WalletdepositComponent } from './walletdeposit.component';

describe('WalletdepositComponent', () => {
  let component: WalletdepositComponent;
  let fixture: ComponentFixture<WalletdepositComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ WalletdepositComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(WalletdepositComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
