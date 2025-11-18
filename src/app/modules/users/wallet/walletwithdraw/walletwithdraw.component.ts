import { Component, OnInit, Input } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { AuthService, HttpService, AlertService } from 'src/app/core/services';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Router } from '@angular/router';
import { APIS, URLS, FORM_VALIDATION, MESSAGES, PAYMENT_CUSTOM_ROUTES, REGEX, USER_DETAILS } from 'src/app/common/constants';
import { Payment_Methods } from 'src/app/core/mocks/payment-methods';
import { forkJoin } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TranslateService } from '@ngx-translate/core';
import { HeaderService } from '../../../../core/services/header.service';

@Component({
  selector: 'app-walletwithdraw',
  templateUrl: './walletwithdraw.component.html',
  styleUrls: ['./walletwithdraw.component.scss']
})
export class WalletwithdrawComponent implements OnInit {

  form: FormGroup;
  // @Input() methodData: any;
  methodData;
  step = 1;
  currency = 'EUR';
  paymentMethods = [];
  recentUsedMethods = [];
  successMessage;
  title;
  allCurrencies = [];
  playerData;
  statusData;
  invalidAmount = false;
  invalidAmountMessage;

  balance = 0;
  dropDownCurrency;
  withdrawable;
  lockedByBonus;
  @Input() balanceData;
  @Input() selectedCurrency;
  show100 = false;
  show200 = false;
  show500 = false;
  withdrawalValue;
  selectedPaymentMethod = false;
  methodClicked = false;
  selectedWithdrawlMethodIndex = -1;
  selectedMethodFields;
  currentYear;
  email;
  phoneNo;
  panNo;

  range = (start, stop, step) => Array.from({ length: (stop - start) / step + 1 }, (_, i) => start + (i * step));

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private httpService: HttpService,
    private router: Router,
    private activeModal: NgbActiveModal,
    private alertService: AlertService,
    private translate: TranslateService,
    private headerService: HeaderService
  ) {
    this.errorHandler = this.errorHandler.bind(this);
  }

  ngOnInit(): void {
    if (this.statusData) {
      this.step = 3;
      return;
    }

    this.show100 = true;
    this.withdrawalValue = 100;
    this.methodClicked = false;

    this.currency = this.authService.getUserData('currency');
    this.dropDownCurrency = []

    // for (var i = 0; i < this.balanceData.length; i++) {
    // if (this.balanceData[i].selected == true) {
    console.log("selected curr")
    console.log("this.balance: ", this.balanceData)
    console.log("this.selectedCurrency: ", this.selectedCurrency)


    this.initForm();
    this.getAPIData();

    this.headerService.headerData.subscribe((res) => {
      console.log(" header data res: ", res)
      if (res) {
        if (res.currencies) {
          this.allCurrencies = res.currencies;
        }
        this.balanceData = res.playerAccounts;
        this.currency = this.authService.getUserData(USER_DETAILS.Currency);
        console.log("this.currency: ", this.currency)
        console.log("this.balanceData: ", this.balanceData)

        for (var i = 0; i < this.balanceData.length; i++) {
          if ((this.currency == this.balanceData[i].currency) && this.balanceData[i].selected) {
            console.log("selected curr")
            this.balance = this.balanceData[i].amount_cents;
            // this.currency = this.balanceData[i].currency;
            this.withdrawable = this.balanceData[i].available_to_cashout_cents;
            this.lockedByBonus = (this.balanceData[i].amount_cents - this.balanceData[i].available_to_cashout_cents);
          }
          this.dropDownCurrency.push(this.balanceData[i].currency);
        }
      }
    });
    console.log(this.form.controls)
    console.log("this.balanceData: ", this.balanceData)


    // for (var i = 0; i < this.balanceData.length; i++) {
    //   this.dropDownCurrency.push(this.balanceData[i].currency);
    //   if (this.currency == this.balanceData[i].currency) {
    //     this.balance = this.balanceData[i].amount_cents;
    //     this.withdrawable = this.balanceData[i].available_to_cashout_cents;
    //     this.lockedByBonus = this.balance = this.balanceData[i].amount_cents - this.balanceData[i].available_to_cashout_cents;
    //     ;
    //   }
    // }
    console.log("this.balance: ", this.balance)
    console.log("this.curre: ", this.currency)
  }
  /** -- function to initialize the form */
  initForm() {
    this.form = this.formBuilder.group({
      amount: [this.withdrawalValue, [Validators.required]],
      balanceAmount: [this.balance, [Validators.required]],
      currency: [this.currency],
      email: [this.email],
      encCreditcardNumber: [],
      cardHolder: [],
      expiry_date: this.formBuilder.group({
        expiryMonth: [],
        expiryYear: [],
        month: [],
        year: []
      }),
      cvv: [],
      phone: [this.phoneNo],
      pan: [this.panNo]
    });
  }

  getAPIData() {
    let apiCalls = [
      this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`),
      this.httpService.getData(APIS.PLAYER.DATA),
      this.httpService.getData(APIS.PAYMENTS.PAYMENT_ACCOUNTS, { kind: "cashout" }),
      this.httpService.getData(APIS.USER_LIMITS),
      this.httpService.getData(APIS.CURRENCIES)
    ]

    forkJoin(apiCalls).subscribe((res) => {
      this.paymentMethods = ((res[0] || {}).body || {}).methods || Payment_Methods.methods;
      console.log("this.paymentMethods in wallet withdraw1: ", this.paymentMethods)

      this.paymentMethods = this.paymentMethods.filter((method) => {
        return method.cashout;
      });
      this.playerData = (res[1] || {}).body;
      this.recentUsedMethods = (res[2] || {}).body;
      this.allCurrencies = (res[4] || {}).body;

      // this.selectedWithdrawlMethod(this.paymentMethods[0], 0);
      console.log("this.paymentMethods in wallet withdraw2: ", this.paymentMethods)

      // this.methodData = this.paymentMethods[0];
      // this.selectedWithdrawlMethodIndex = 0;

    });
  }
  // stepSkip() {
  //   if (this.step == 1 && this.methodData) {
  //     this.processPayment(this.methodData);
  //   } else {
  //     this.step++;
  //   }

  // }

  close(value?) {
    this.activeModal.close();
  }

  get controls() {
    return this.form.controls;
  }

  getUrl(method) {
    return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-${method.brand}.svg`;
  }

  get formControls() {
    // console.log(this.form.controls)
    return this.form.controls;
  }

  // processPayment(method) {
  processPayment() {

    console.log("check withdaw", this.methodData);
    if (this.controls.amount.value >= (+this.methodData.cashout.min) && this.controls.amount.value <= (+this.methodData.cashout.max)) {
      this.invalidAmountMessage = '';
      this.invalidAmount = false;
      let data = {
        amount: this.controls.amount.value,
        currency: this.currency,
        payment_action: "cashout",
        payment_method: this.methodData.id,
        //TODO: for handling deposits payment
        custom_routes: PAYMENT_CUSTOM_ROUTES,
        NeoSurfEmail: this.controls.email.value,
        accountId: this.controls.email.value,
        recipient: this.controls.email.value,
        phone: parseInt(this.controls.phone.value)
      }
      console.log("data: ", data)

      // {"payment_method":"mbp-13","currency":"BTC","payment_action":"cashout","amount":0.001,"recipient":"1L5Yz6eh6JQUMHJc2oanWtE8QYQm1jAokt"}
      this.httpService.postData(`${APIS.PAYMENTS.PAYMENT_PROCESSING}`, data).subscribe((paymentDetails: any) => {
        this.initPayment(paymentDetails);
        // this.activeModal.close();
        // this.router.navigate(['/payment/success']);
      }, this.errorHandler);

    } else {
      this.invalidAmount = true;
      if (this.controls.amount.value < (+this.methodData.cashout.min)) {
        this.invalidAmountMessage = this.getMessages(FORM_VALIDATION.AMOUNT_LESS_THAN_REQUIRED);
      }
      if (this.controls.amount.value > (+this.methodData.cashout.max)) {
        this.invalidAmountMessage = this.getMessages(FORM_VALIDATION.AMOUNT_EXCEEDING_LIMIT);
      }
    }

  }

  initPayment(paymentData) {
    console.log("paymentData.mode-->", paymentData.mode);
    switch (paymentData.mode) {
      case 'notify':
        this.title = "Processing";
        this.successMessage = this.getMessages(MESSAGES.SUCCESS.REQUEST_ACCEPTED);
        this.step = 3;
        break;

      case 'redirect':
        window.location.href = paymentData.url;
        break;

      case 'page_redirect':
        let formData = new FormData();
        formData.append("params", paymentData.options.data.params);
        this.httpService.post(paymentData.options.url, formData).subscribe(paymentDetails => {
          console.log(paymentDetails);
        });
    }
  }

  getName(name, method) {
    switch (name) {
      case 'bank':
        return 'Bank Transfer';
      case 'online_bank_transfer':
        if (method.provider == 'skrill') {
          return 'Skrill Rapid Transfer'
        } else {
          return name.split('_').join(" ");
        }
      default:
        return name.split('_').join(" ");
    }
  }

  back() {
    this.invalidAmount = false;
    this.step--;
  }

  getMessages(message) {
    return this.translate.instant(message);
  }

  errorHandler(error) {
    let errors = Object.keys(error);
    errors.forEach(key => {
      let titles = Object.keys(error[key]);
      titles.forEach((err) => {
        this.alertService.error(`${(error[key][err])}`);
      })
    });
  }


  selectedValue(event) {
    this.invalidAmount = false;

    console.log(event);
    console.log(parseInt(event.target.innerHTML));

    this.withdrawalValue = parseInt(event.target.innerHTML)
    this.form.patchValue({ amount: parseInt(event.target.innerHTML) })
    // this.depositForm.patchValue({ amount: parseInt(event.target.innerHTML) })

    console.log("this.withdrawalValue: ", this.withdrawalValue)
    console.log("this.form.controls: ", this.form.controls)

    this.valueCheck(event.target.innerHTML);
  }

  valueCheck(val) {
    console.log("val: ", val)
    if (val == 100) {
      this.show100 = true;
      this.show200 = false;
      this.show500 = false;
    }
    if (val == 200) {
      this.show200 = true;
      this.show100 = false;
      this.show500 = false;
    }
    if (val == 500) {
      this.show500 = true;
      this.show100 = false;
      this.show200 = false;
    }
  }

  changeCurrency(event) {
    console.log("event: ", event.target.innerHTML)
    console.log("this.form: ", this.form)
    this.form.patchValue({ currency: event.target.innerHTML })

    this.currency = event.target.innerHTML;
    console.log("this.curency: ", this.currency)
    for (var i = 0; i < this.balanceData.length; i++) {
      if (event.target.innerHTML == this.balanceData[i].currency) {
        // this.currency = this.balanceData[0].currency;
        this.withdrawable = this.balanceData[i].available_to_cashout_cents;
        this.lockedByBonus = this.balanceData[i].amount_cents - this.balanceData[i].available_to_cashout_cents;
        this.form.patchValue({ balanceAmount: this.balanceData[i].amount_cents });
      }
    }

    this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`).subscribe(paymentMethods => {
      console.log("paymentMethods: ", paymentMethods)
      this.paymentMethods = ((paymentMethods || {}).body || {}).methods || Payment_Methods.methods;
      console.log("this.paymentMethods in wallet withdraw1 on curr change: ", this.paymentMethods)

      this.paymentMethods = this.paymentMethods.filter((method) => {
        return method.cashout;
      });
      console.log("this.paymentMethods in wallet withdraw1 on curr change: ", this.paymentMethods)
      console.log("this.paymentMethods in wallet withdraw2: ", this.paymentMethods)
      this.methodData = this.paymentMethods[0];
      this.selectedWithdrawlMethod(this.methodData, 0);
      this.selectedWithdrawlMethodIndex = 0;
    })
    console.log("this.form.controls: ", this.form.controls)
  }

  withdrawlValueChange(event) {
    console.log("event.target.value: ", event.target.value)
    this.invalidAmount = false;

    this.withdrawalValue = parseInt(event.target.value);
    this.form.patchValue({ amount: parseInt(event.target.value) });
    // this.depositForm.patchValue({ amount: parseInt(event.target.value) })

    // this.controls.amount = this.depositSum;
    console.log("this.controls.amount: ", this.form.controls)
    console.log("this.depositSum: ", this.withdrawalValue)

    if (this.withdrawalValue != 100 && this.withdrawalValue != 200 && this.withdrawalValue != 500) {
      this.show200 = false;
      this.show100 = false;
      this.show500 = false;
    }
    else {
      this.valueCheck(this.withdrawalValue);
    }
  }

  selectedWithdrawlMethod(method, index) {
    console.log("Selected method: ", method)
    console.log("Selected method index: ", index)
    this.methodClicked = true;
    this.selectedWithdrawlMethodIndex = index;
    this.methodData = method;

    if (method?.cashout_form_fields) {
      this.selectedMethodFields = this.filterFields(method?.cashout_form_fields.fields);
    }
    else if (!method?.cashout_form_fields && method?.deposit_form_fields) {
      // for (var i = 0; i < method.deposit_form_fields.fields.length; i++) {
      //   var amt = [];

      //   console.log("method.deposit_form_fields.fields.field : ", method.deposit_form_fields.fields[i].field)
      //   if (method.deposit_form_fields.fields[i].field == "amount") {
      //     amt.push(method?.deposit_form_fields.fields[i]);
      //     this.selectedMethodFields = this.filterFields(amt);
      //   }
      // }

      this.selectedMethodFields = this.filterFields(method?.deposit_form_fields.fields);
      console.log("this.selectedMethodFields: ", this.selectedMethodFields)
    }
    // if (method.deposit_form_fields) {
    //   this.selectedMethodFields = this.filterFields(method?.deposit_form_fields.fields);
    // }
    console.log("this.selectedMethodFields: ", this.selectedMethodFields)

  }

  /**
  * Filtering deposit method form fields data
  * @param fields 
  */
  filterFields(fields) {
    let fieldsArray = [];
    fields.forEach(field => {
      let value = {};
      value['field'] = field.field;
      value['value'] = field?.value || '';

      if (field.field == "email" || field.field == "NeoSurfEmail" || field.field == "account") {
        // this.email = field?.value;
        this.form.patchValue({ email: field?.value })
      }
      if (field.field == "phone" || field.field == "phoneNumber") {
        // this.phoneNo = field?.value;
        this.form.patchValue({ phone: field?.value })

      }
      if (field?.html_content) {
        fieldsArray.push(field);
      } else {
        switch (field.field) {
          case 'amount':
            // value['label'] = "Amount"
            value['label'] = "Withdrawal sum"
            value['type'] = "number";
            value['step'] = field.step;
            value['validations'] = { min: field?.min || null, max: field?.max || null };
            value['value'] = this.form.controls.amount.value || field?.value || '';
            break;
          case 'email':
            value['label'] = "Email"
            value['type'] = "text";
            value['validations'] = { pattern: REGEX.EMAIL }
            break;
          case 'account' || 'NeoSurfEmail':
            value['label'] = "Email"
            value['type'] = "text";
            value['field'] = "email";
            value['validations'] = { pattern: REGEX.EMAIL }
            break;
          case 'NeoSurfEmail':
            value['label'] = "Email"
            value['type'] = "text";
            value['field'] = "email";
            value['validations'] = { pattern: REGEX.EMAIL }
            break;
          case 'service':
            value['label'] = "Services"
            value['type'] = 'select';
            // value['validations']={required:true};
            value['options'] = field?.options;
            break;
          case 'phone' || 'phoneNumber':
            value['label'] = "Phone Number"
            value['type'] = 'phone',
              value['validations'] = {
                pattern: REGEX.ONLY_DIGITS,
                maxLength: 16,
                minLength: 5
              };
            break;
          case 'pan':
            value['label'] = "PAN"
            value['type'] = "pan";
            value['field'] = "pan";
            // value['validations'] = { pattern: REGEX.EMAIL }
            break;
          case 'encCreditcardNumber':
            value['label'] = "Card Number"
            value['type'] = field.type,
              value['validations'] = {
                required: true,
              }
            break;
          case 'cardHolder':
            value['label'] = "Card Holder"
            value['type'] = 'cardHolder',
              value['validations'] = {
                required: true,
              }
            break;
          case 'expiry_date':
            value['label'] = "Expiry Date"
            value['type'] = field.type,
              value['validations'] = {
                required: true,
              }
            value['month'] = field.month_field;
            value['year'] = field.year_field
            value['show_full_year'] = field.show_full_year
            break;
          case 'cvv':
            value['label'] = "Cvv"
            value['type'] = 'cvv';
            value['validations'] = {
              minLength: 3,
              required: true,
            }
        }
        console.log("value : ", value)
        fieldsArray.push(value);
      }
    });
    return fieldsArray;
  }

  getExpiryYear(method) {
    if (!method.show_full_year) {
      this.currentYear = +(new Date().getFullYear().toString().substr(-2));
    } else {
      this.currentYear = +(new Date().getFullYear())
    }
    let range = this.range(this.currentYear, this.currentYear + 15, 1);
    return range;

  }


}

