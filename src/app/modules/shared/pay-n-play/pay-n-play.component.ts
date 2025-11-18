import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { HttpService, AlertService, SharedService } from 'src/app/core/services';
import { FormBuilder, FormGroup, FormControl, Validators } from '@angular/forms';
import { APIS, USER_DETAILS, PAY_N_PLAY_AMOUNT_OPTIONS, MODALS } from 'src/app/common/constants';
import { TranslateService } from '@ngx-translate/core';
import * as _ from 'lodash'

@Component({
  selector: 'app-pay-n-play',
  templateUrl: './pay-n-play.component.html',
  styleUrls: ['./pay-n-play.component.scss']
})
export class PayNPlayComponent implements OnInit {

  @Input() content;
  @Input() closeButton;
  @Input() type;
  @Output() clicked = new EventEmitter();
  amounts = PAY_N_PLAY_AMOUNT_OPTIONS;
  title;
  data;
  formData;
  apiUrl;
  currenciesField;
  group = {};
  step = 1;
  url;
  currentIp;
  form: FormGroup;
  constructor(
    private fb: FormBuilder,
    private httpService: HttpService,
    private alertService: AlertService,
    private translate: TranslateService,
    private sharedService: SharedService
  ) {
    this.errorHandler = this.errorHandler.bind(this);
  }

  ngOnInit(): void {

    this.sharedService.currentIP.subscribe((res) => {
      console.log("Current ip: ", res);
      this.currentIp = res;
    })
    this.initForm();
    this.getAPIData();
    if (this.type == MODALS.LOGIN) {
      if (this.currentIp.country_code != "DE") {
        this.step = 2;
      }
    }
  }

  getAPIData() {
    this.httpService.getData(APIS.PAY_N_PLAY.SETTINGS).subscribe((res) => {
      if (res) {
        if (this.type == MODALS.LOGIN) {
          this.data = res.body.sign_in;
          // this.form.controls.amount.setValue('20')
          if (this.currentIp.country_code == "DE") {
            this.form.controls.amount.setValue('50')
          }

        } else if (this.type == MODALS.SIGNUP) {
          this.form.controls.amount.setValue('50')
          this.data = res.body.sign_up;
        }
        this.apiUrl = this.data?.payment_system_pay_n_play_form?.url;
        this.formData = this.data?.payment_system_pay_n_play_form?.fields;
        this.currenciesField = this.formData.find((res) => {
          if (res.field == USER_DETAILS.Currency) {
            this.formControls.currency.setValue(res?.options[0]);
          }
          return res.field == USER_DETAILS.Currency;
        })
        if (this.type == MODALS.LOGIN) {
          if (this.currentIp.country_code != "DE") {
            this.onSubmit();
          }
        }
      }
    })

  }

  selectCurrency(currency) {
    this.formControls.currency.setValue(currency);
  }

  getText(value) {
    return this.translate.instant(value);
  }

  initForm() {
    // this.form = this.buildForm();

    this.form = this.fb.group({
      amount: [''],
      currency: ['', Validators.required]
    })
  }

  buildForm() {
    if (this.formData) {
      this.formData.forEach((item, i) => {
        this.group[item.field] = new FormControl('', Validators.required);
      })
      // console.log(this.group)
      return new FormGroup(this.group)
    }
  }

  get formControls() { return this.form.controls; }

  selectAmount(value) {
    this.formControls.amount.setValue(value);
  }

  onSubmit() {
    let data = { payment_system_pay_n_play_form: this.form.value };
    if (this.currentIp.country_code != "FI") {
      data['payment_system_pay_n_play_form']['amount'] = parseInt(data['payment_system_pay_n_play_form']['amount'])

    }
    else {
      delete data['payment_system_pay_n_play_form']['amount'];
    }
    // data=_.pickBy(data.payment_system_pay_n_play_form, val => ![null, undefined, ''].includes(val));
    this.httpService.postData(this.apiUrl, data).subscribe((res) => {
      if (res) {
        // this.handlePayments(res);
        this.handleRedirect(res);
      }
    }, this.errorHandler);
  }

  handlePayments(response) {
    switch (response.mode) {
      case 'notify':
        return this.handleNotify();
      case 'redirect':
        return this.handleRedirect(response);
      case 'page_redirect': {
        return this.handlePageRedirect(response);
      }
      //   case 'page': {
      //     const {url, width, height} = response.options;
      //     return openPageInIframe({url, width, height});
      // }
      //   case 'form_redirect':
      //       return handleFormRedirect(response);
      //   case 'polling':
      //       return handlePolling(response, requester);
      default:
        return response;
    }
  }

  handleNotify() {

  }

  handleRedirect(response) {
    this.url = response.url
    this.step = 2;
    // window.location.href = response.url;
  }

  errorHandler(errs) {
    console.log(errs);
    let string = '';
    let errors = [];
    let profileErrors = [];
    errors = Object.keys(errs);
    string = this.getErrorString(errors, errs);
    this.alertService.error(string);
  }

  getErrorString(errors, obj) {
    let string = '';
    errors.forEach(field => {
      let errNames = Object.keys(obj[field]);
      errNames.forEach(err => {
        string = string + `${field}: ${(obj[field][err])}\n`
      });
    });
    return string;
  }

  handlePageRedirect(response) {
    let formData = new FormData();
    formData.append("params", response.options.data.params);
    this.httpService.post(response.options.url, formData).subscribe(paymentDetails => {
      console.log(paymentDetails);
    });
  }

  plus() {
    if (!this.formControls.amount.value) {
      this.formControls.amount.setValue('10');
    } else {
      let value = +this.formControls.amount.value + this.getInc(+this.formControls.amount.value);
      if (value <= 4000) {
        if (this.amounts[this.amounts.length - 1] + this.getInc(+this.formControls.amount.value) <= 4000 && value > this.amounts[this.amounts.length - 1]) {
          this.amounts.shift();
          this.amounts.push(this.amounts[1] + this.getInc(+this.formControls.amount.value))
        }
        this.formControls.amount.setValue(value);
      }
    }
  }

  minus() {
    if (this.formControls.amount.value > 10) {
      let value = +this.formControls.amount.value - this.getDec(+this.formControls.amount.value);
      if (value >= 20) {
        if (this.amounts[0] - this.getDec(+this.formControls.amount.value) >= 20 && value < this.amounts[0]) {
          this.amounts.unshift(this.amounts[0] - this.getDec(+this.formControls.amount.value));
          this.amounts.pop();
        }
        this.formControls.amount.setValue(value);
      }
    }
  }

  getInc(value) {
    // if(value >=10 && value<50) {
    //   return 10;
    // } 
    // else if(value >=50 && value<100) {
    //   return 25;
    // } 
    // else if(value >=100 && value<200){
    //   return 50;
    // }
    // else if(value >=200 && value<1000){
    //   return 100;
    // }
    // else if(value >=1000 && value<5000){
    //   return 500;
    // }
    // else if(value >=1000){
    //   return 1000;
    // }
    return 50;
  }

  getDec(value) {
    // if(value >10 && value<=50) {
    //   return 10;
    // } 
    // else if(value >50 && value<=100) {
    //   return 25;
    // } 
    // else if(value >100 && value<=200){
    //   return 50;
    // }
    // else if(value >200 && value<=1000){
    //   return 100;
    // }
    // else if(value >1000 && value<=5000){
    //   return 500;
    // }
    // else if(value >1000){
    //   return 1000;
    // }
    return 50;
  }

  close() {
    this.clicked.emit(true);
  }

}
