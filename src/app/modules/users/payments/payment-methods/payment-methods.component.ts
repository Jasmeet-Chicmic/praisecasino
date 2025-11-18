import { Component, OnInit } from '@angular/core';
import { HttpService, AuthService, ModalService, SharedService } from 'src/app/core/services';
import { APIS, DISCARDED_PAYMENT_METHODS, MODALS, URLS } from 'src/app/common/constants';
import { DepositsComponent } from '../deposits/deposits.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { environment } from 'src/environments/environment';
import { WithdrawComponent } from '../withdraw/withdraw.component';
import { RegisterComponent } from 'src/app/modules/auth/register/register.component';
import * as _ from 'lodash';
import { TranslateService } from '@ngx-translate/core';
import { Title } from '@angular/platform-browser';
import { PayNPlayModalComponent } from '../../../shared/pay-n-play-modal/pay-n-play-modal.component';

@Component({
  selector: 'app-payment-methods',
  templateUrl: './payment-methods.component.html',
  styleUrls: ['./payment-methods.component.scss']
})
export class PaymentMethodsComponent implements OnInit {

  html: InnerHTML;
  currency;
  loggedIn = false;
  depositMethods = [];
  cashoutMethods = [];
  paymentMethods = [];
  isPNPAllowed: boolean;
  discardedMethods=DISCARDED_PAYMENT_METHODS;
  signup_button=this.translate.instant('links_text.sign_up');
  depositButton=this.translate.instant('links_text.deposit');
  constructor(
    private httpService: HttpService,
    private authService: AuthService,
    private ngModal: NgbModal,
    private modalService:ModalService,
    private titleService:Title,
    private translate: TranslateService,
    private sharedService:SharedService
  ) {}

  ngOnInit(): void {
    this.titleService.setTitle(this.translate.instant('page_titles.payment_methods'))
    this.authService.authentication.subscribe((res) => {
      this.loggedIn = !!res;
    });
    this.currency = this.authService.getUserData('currency') || 'EUR';
    this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`).subscribe((res) => {
      console.log(((res || {}).body || {}).methods)
      let methods=(((res || {}).body || {}).methods);
      this.filterPaymentMethods(methods);
    })

    this.sharedService.pnpAlowed.subscribe(res=>{
      this.isPNPAllowed=res;
      if(res && this.translate.currentLang=='fi') {
        this.signup_button=this.translate.instant('links_text.sign_up_pnp');
        this.depositButton=this.translate.instant('text.deposit_and_play');
      }
    });
  }

  filterPaymentMethods(paymentMethods){
    this.paymentMethods = paymentMethods;
    this.depositMethods = this.paymentMethods.filter((method) => {
      return method.deposit && !_.find(this.discardedMethods, {brand:method.brand,provider:method.provider});
    });
    this.cashoutMethods = this.paymentMethods.filter((method) => {
      return method.cashout && !_.find(this.discardedMethods, {brand:method.brand,provider:method.provider});;
    });
  }

  getName(name,method) {
    switch(name) {
      case 'bank':
        return 'Bank Transfer';
      case 'online_bank_transfer':
        if(method.provider=='skrill'){
        return 'Skrill Rapid Transfer'
        } else {
          return name.split('_').join(" ");
        }
      default:
        return name.split('_').join(" ");
    }
  }

  getUrl(method) {
    switch(method.brand) {
      case 'bank':
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-banklocal.svg`;
      default:
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-${method.brand}.svg`;
    }
  }

  getProcessingTime(time) {
    switch (true) {
      case (time ==='instant'):
        return time;
      case _.isObject(time):
        return `${time.min} to ${time.max} banking days`
      default:
        return time;;
  }
  }

  onSignUp() {
    if(this.isPNPAllowed && !this.loggedIn) {
      let modalRef=this.ngModal.open(PayNPlayModalComponent, {
        size: 'md',
        keyboard: false,
        windowClass: 'pnp-modal',
        centered: true
      });
      modalRef.componentInstance.type=MODALS.SIGNUP;
    } else {
    this.modalService.openModal(RegisterComponent);
    }
  }

  openDeposits(method) {
    let depositsModal = this.ngModal.open(DepositsComponent, {
      size: 'lg',
      keyboard: false,
      windowClass: 'modal-active'
    });
    depositsModal.componentInstance.methodData = method;
  }

  openWithdrawals(method) {
    // this.modalService.openModal(WithdrawComponent);
    let modal = this.ngModal.open(WithdrawComponent, {
      size: 'lg',
      keyboard: false,
      windowClass: 'modal-active'
    });
    modal.componentInstance.methodData = method;
  }

}
