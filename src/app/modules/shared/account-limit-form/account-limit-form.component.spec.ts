import { async, ComponentFixture, TestBed } from '@angular/core/testing';

import { AccountLimitFormComponent } from './account-limit-form.component';

describe('AccountLimitFormComponent', () => {
  let component: AccountLimitFormComponent;
  let fixture: ComponentFixture<AccountLimitFormComponent>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ AccountLimitFormComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AccountLimitFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
