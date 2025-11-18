import { Component, Input, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AlertService, HttpService, AuthService, SharedService } from 'src/app/core/services';
import { Router } from '@angular/router';
import { APIS, URLS, MESSAGES, FORM_VALIDATION, DISCARDED_PAYMENT_METHODS, REGEX, PAYMENT_CUSTOM_ROUTES, TRANSACTION_TYPES, DEFAULT_VALUES, PROMOTION_BONUSES_TYPE, WEEKDAYS, MODALS, USER_DETAILS } from 'src/app/common/constants';
import { Payment_Methods } from 'src/app/core/mocks/payment-methods';
import { forkJoin } from 'rxjs';
import { MyProfileComponent } from '../../my-profile/my-profile.component';
import { environment } from 'src/environments/environment';
import * as _ from 'lodash';
import { ScriptLoaderService } from 'src/app/core/services/script.service';
import { TranslateService } from '@ngx-translate/core';
import { analyzeFileForInjectables } from '@angular/compiler';
import { HeaderService } from '../../../../core/services/header.service';


@Component({
  selector: 'app-walletdeposit',
  templateUrl: './walletdeposit.component.html',
  styleUrls: ['./walletdeposit.component.scss']
})
export class WalletdepositComponent implements OnInit {

  form: FormGroup;
  depositForm: FormGroup;
  methodData;
  step;
  depositAmount;
  isDeposits;
  show: Boolean = false;
  closeModal: Boolean = false;
  currency;
  paymentMethods = [];
  recentUsedMethods = [];
  successMessage;
  selectedMethod;
  bonusTypes = [];
  title;
  allCurrencies = [];
  playerData;
  statusData;
  group = {};
  invalidAmount = false;
  encryptionScript;
  invalidAmountMessage;
  currentYear;
  selectedMethodFields = []
  discardedMethods = DISCARDED_PAYMENT_METHODS;
  STEPS = {
    AMOUNT: 1,
    PAYMENT_METHODS: 2,
    PAYMENT_DETAILS: 3,
    STATUS: 4
  }
  range = (start, stop, step) => Array.from({ length: (stop - start) / step + 1 }, (_, i) => start + (i * step));

  show25 = true;
  show50 = false;
  show100 = false;
  show200 = false;
  show500 = false;
  depositSum;
  selectedPaymentMethod;
  methodClicked = false;

  @Input() balanceData;
  @Input() selectedCurrency;
  dropDownCurrency;
  balance = 0;
  amount;
  useBonuses;
  selectedMethodIndex = -1;
  promocode;
  promocodeFlag = false;
  promocodeMsg;
  // selectedCurrency;

  page = "deposit";
  filteredSlides = [];
  slides: any = [];
  depositsCount = 0;
  bonusTypes1 = PROMOTION_BONUSES_TYPE;
  activeBonusType = PROMOTION_BONUSES_TYPE.STANDARD;
  displayBonusType;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private httpService: HttpService,
    private router: Router,
    private activeModal: NgbActiveModal,
    private alertService: AlertService,
    private ngModal: NgbModal,
    private scriptService: ScriptLoaderService,
    private translate: TranslateService,
    private sharedService: SharedService,
    private headerService: HeaderService
  ) {
    this.errorHandler = this.errorHandler.bind(this);
  }

  ngOnInit(): void {
    if (this.statusData) {
      this.step = this.STEPS.STATUS;
      return;
    } else {
      this.step = this.STEPS.AMOUNT;
    }
    this.currency = this.authService.getUserData('currency') || 'EUR';
    this.dropDownCurrency = []
    this.useBonuses = false;
    // this.amount = this.balanceData[0].amount_cents

    console.log("this.balance: ", this.balance)
    console.log("this.selectedCurrency : ", this.selectedCurrency)
    this.promocodeFlag = false;
    this.show25 = true;
    this.depositSum = 25;
    this.methodClicked = false;

    this.initForm();
    this.getAPIData();
    this.getData();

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
            this.currency = this.balanceData[i].currency;
          }
          this.dropDownCurrency.push(this.balanceData[i].currency);
        }
      }
    });
    console.log(this.form.controls)
    console.log("this ,balance data: ", this.balanceData)


    //   this.accountBalance = this.playerAccounts.find((account) => {
    //     console.log("acc", account)
    //     console.log(this.currency)
    //     return account.currency == this.currency;
    //   })
    //   if (!this.accountBalance) {
    //     this.accountBalance = "0";
    //   }
    //   console.log("get player accounts balance: ", this.accountBalance)
    //   console.log("this.playerAccounts: ", this.playerAccounts)
    // } else {
    //   this.headerService.fetchData();
    // }
    // });


    console.log("this.balance: ", this.balance)

    console.log("this ,balance data: ", this.balanceData)
    console.log("this.currency: ", this.currency)
    console.log("this.form.controls: ", this.form.controls)
  }
  /** -- function to initialize the form */
  initForm() {
    this.form = this.formBuilder.group({
      // amount: ['', [Validators.required]],
      // currency: [this.currency[0]],
      balanceAmount: [this.balance, [Validators.required]],
      currency: [this.currency],
      amount: [this.depositSum, [Validators.required]]
    });

    // this.depositForm.patchValue({ amount: this.depositSum })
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

  getAPIData() {
    let apiCalls = [
      this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`),
      this.httpService.getData(APIS.PLAYER.DATA),
      this.httpService.getData(APIS.PAYMENTS.PAYMENT_ACCOUNTS, { kind: TRANSACTION_TYPES.DEPOSIT }),
      this.httpService.getData(APIS.USER_LIMITS),
      this.httpService.getData(APIS.CURRENCIES)
    ]

    forkJoin(apiCalls).subscribe((res) => {

      this.paymentMethods = ((res[0] || {}).body || {}).methods || Payment_Methods.methods;
      this.paymentMethods = this.paymentMethods.filter((method) => {
        return method.deposit && !_.find(this.discardedMethods, { brand: method.brand, provider: method.provider });;
      });
      this.playerData = (res[1] || {}).body;
      this.recentUsedMethods = (res[2] || {}).body;
      this.allCurrencies = (res[4] || {}).body;

      console.log("this.paymentMethods: ", this.paymentMethods)

      // if (!this.methodClicked) {
      // this.methodData = this.paymentMethods[0];
      // this.selectedMethodIndex = 0;
      // }
      console.log("this.methodData", this.methodData)

      // this.initPaymentProcessing(this.methodData);
    });

    this.httpService.getData(APIS.PLAYER.DEPOSIT_BONUSES).subscribe((res) => {
      this.bonusTypes = (res || {}).body;
    });



    console.log("this.allCurrencies: ", this.allCurrencies)
    console.log("this.players data: ", this.playerData)
    console.log("bonusTypes: ", this.bonusTypes)
  }

  getData() {
    this.sharedService.snippets.subscribe(res => {
      if (res.length > 0) {
        let data = JSON.parse(res.find(snippet => snippet.id == "bonus-of-day")?.content)
        if (this.slides.length == 0) {
          this.slides = data.offers || [];
          this.slides = this.slides.map(offer => {
            return offer?.highroller && offer.standard ? { ...offer, activeType: this.bonusTypes1.STANDARD } : offer
          });
        }
        this.title = data.title;
        // this.getAPIData();
        this.httpService.getData(APIS.PLAYER.STATS).subscribe((res) => {
          if (res.body) {
            this.depositsCount = res?.body?.deposits_count || 0;
          }
          this.filterOffers(this.slides);
        })
      }
    });

    this.displayBonusType = this.translate.instant(`title.${this.activeBonusType}`);

    // this.sharedService.pnpAlowed.subscribe(res => {
    //   this.isPNPAllowed = res;
    // });
  }


  /**
   * Checks if the amount is valid for selected method and send data for initiate payment processing
   * @param method 
   */
  checkDepositMethodFields(method, index) {
    this.methodClicked = true;
    this.methodData = method;
    this.selectedMethodIndex = index;

    console.log("method called: ", method)

    this.selectedPaymentMethod = index;
    if (this.controls.amount.value >= (+method.deposit.min) && this.controls.amount.value <= (+method.deposit.max)) {
      this.invalidAmountMessage = '';
      this.invalidAmount = false;
      if (method) {
        this.initPaymentProcessing(method);
      }
    } else {
      this.invalidAmount = true;
      if (this.controls.amount.value < (+method.deposit.min)) {
        this.invalidAmountMessage = this.translate.instant(FORM_VALIDATION.AMOUNT_LESS_THAN_REQUIRED);
      }
      if (this.controls.amount.value > (+method.deposit.max)) {
        this.invalidAmountMessage = this.translate.instant(FORM_VALIDATION.AMOUNT_EXCEEDING_LIMIT);
      }
    }
  }

  /**
 * Checks for other required fields for the selected method and moves to next step
 * @param method 
 */
  initPaymentProcessing(method) {
    this.selectedMethod = method;
    this.selectedMethodFields = this.filterFields(method?.deposit_form_fields.fields);
    console.log("this.selectedMethodFields: ", this.selectedMethodFields)
    this.depositForm = this.buildForm(this.selectedMethodFields);
    // if (this.selectedMethodFields.length > 1) {
    //   this.step = this.STEPS.PAYMENT_DETAILS;
    // } else {
    //   this.processPayment(this.form.value);
    // }

  }


  /**
   * Submitting form
   */
  submit() {
    console.log("this.methodData: ", this.methodData)
    // this.checkDepositMethodFields(this.methodData);
    if (!this.methodClicked) {
      this.checkDepositMethodFields(this.methodData, this.selectedMethodIndex);
    }

    console.log("this.depositForm.value: ", this.depositForm.value)
    let data = { ...this.depositForm.value };
    console.log("data: ", data)
    console.log("this.depositForm.value: ", this.depositForm.value)

    let depositfields = this.selectedMethod?.deposit_form_fields;
    if (depositfields?.config) {
      if (depositfields?.config?.additional_params) {
        data = { ...data, ...depositfields?.config?.additional_params, custom_routes: PAYMENT_CUSTOM_ROUTES };
      }
      if (depositfields?.config?.encrypt_attributes) {
        this.scriptService.load({ name: "encryption", src: depositfields?.config?.encryption_script_url, loaded: false }).subscribe(scriptData => {
          depositfields?.config?.encrypt_attributes.forEach(element => {
            data[element] = window['encryptData'](data[element]) || data[element];
            console.log("data: ", data)
            if (depositfields?.config?.process_url) {
              this.processPaymentWithURL(data, depositfields?.config?.process_url);
            } else {
              this.processPayment(data);
            }
          });
        })
      } else {
        if (depositfields?.config?.process_url) {
          this.processPaymentWithURL(data, depositfields?.config?.process_url);
        } else {
          this.processPayment(data);
        }
      }
    } else {
      this.processPayment(data);
    }
  }

  /**
   * Process payment request if process url is given
   * @param data 
   * @param url 
   */
  processPaymentWithURL(data, url) {
    data = { ...data, attributes: { paymentMethodId: this.selectedMethod.id, custom_routes: PAYMENT_CUSTOM_ROUTES } };
    this.httpService.post(url, data).subscribe((res) => {
      console.log(res);
    })
  }

  /**
   * Process payment with payment API
   * @param data 
   */
  processPayment(data) {
    data = { ...data, payment_method: this.selectedMethod.id, custom_routes: PAYMENT_CUSTOM_ROUTES, currency: this.currency, payment_action: TRANSACTION_TYPES.DEPOSIT };
    this.httpService.postData(`${APIS.PAYMENTS.PAYMENT_PROCESSING}`, data).subscribe((paymentDetails: any) => {
      this.initPayment(paymentDetails);
    }, this.errorHandler);
  }

  /**
   * Initiates payment after getting data submission response
   * @param paymentData 
   */
  initPayment(paymentData) {
    switch (paymentData.mode) {
      case 'notify':
        this.title = "Processing";
        this.successMessage = this.getMessages(MESSAGES.SUCCESS.REQUEST_ACCEPTED);
        this.step = this.STEPS.STATUS;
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
      if (field?.html_content) {
        fieldsArray.push(field);
      } else {
        switch (field.field) {
          case 'amount':
            // value['label'] = "Amount"
            value['label'] = "Deposit sum"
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
          case 'account':
            value['label'] = "Email"
            value['type'] = "text";
            value['validations'] = { pattern: REGEX.EMAIL }
            break;
          case 'NeoSurfEmail':
            value['label'] = "Email"
            value['type'] = "text";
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
            value['type'] = 'text',
              value['validations'] = {
                pattern: REGEX.ONLY_DIGITS,
                maxLength: 16,
                minLength: 5
              };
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
            value['type'] = field.type,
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
        fieldsArray.push(value);
      }
    });
    return fieldsArray;
  }

  /**
   * Builds dynamic form with fields data
   * @param fields 
   */
  buildForm(fields) {
    if (fields) {
      fields.forEach((item, i) => {
        if (item.field) {
          if (item.field == 'expiry_date') {
            let subgroup = {};
            subgroup[item.month] = new FormControl('', this.getValidators(item.validations));
            subgroup[item.year] = new FormControl('', this.getValidators(item.validations));
            this.group[item.field] = new FormGroup(subgroup)
          } else {
            this.group[item.field] = new FormControl(item?.value || '', this.getValidators(item.validations));
          }
        }
      })
      return new FormGroup(this.group)
    }
  }

  /**
 * Get validations for form control
 * @param validations 
 */
  getValidators(validations: any) {
    if (validations) {
      const fieldValidators = Object.keys(validations).map((validator) => {
        if (validator == 'required' || validator == 'email') {
          return Validators[validator];
        } else {
          return Validators[validator](validations[validator]);
        }
      });
      return fieldValidators;
    }
    return;

  }

  close(value?) {
    this.activeModal.close();
  }

  get controls() {
    return this.form.controls;
  }

  /**
   * Get logo image url for payment methods
   * @param method 
   */
  getUrl(method) {
    switch (method.brand) {
      case 'bank':
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-banklocal.svg`;
      default:
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-${method.brand}.svg`;
    }
  }

  get formControls() { return this.form.controls; }

  // /**
  //  * 
  //  * @param bonus 
  //  */
  // getMaxAmount(bonus) {
  //   let obj=bonus.bonuses[0].attributes[0].value.default.find(value => {
  //     return value.currency==this.currency;
  //   });
  //   if(obj) {
  //     return obj.amount_cents;
  //   }
  //   return bonus.bonuses[0].attributes[0].value.default[0]?.amount_cents;
  // }

  // getValue(bonus) {
  //   if(this.playerData){
  //   let status = (this.playerData || {}).statuses.find(status => {
  //     return status.id == bonus.bonuses[0].conditions[0].value[0]
  //   });
  //   if (status) {
  //     return true;
  //   }
  // }
  //   return false;
  // }

  // updateBonuses(event, bonus) {
  //   let groups = {};
  //   if (event.target.checked) {
  //     if (((this.playerData || {}).statuses || {}).length > 0) {
  //       groups['remove'] = [];
  //       groups['remove'].push(((this.playerData || {}).statuses[0] || {}).id);
  //     }
  //     groups['add'] = [];
  //     groups['add'].push(bonus.bonuses[0].conditions[0].value[0]);
  //   } else {
  //     groups['remove'] = [];
  //     groups['remove'].push(bonus.bonuses[0].conditions[0].value[0]);
  //   }
  //   this.httpService.postData(APIS.PLAYER.GROUPS, { groups: groups }).subscribe((res) => {
  //     this.httpService.getData(APIS.PLAYER.DATA).subscribe((res) => {
  //       this.playerData = (res || {}).body;
  //     });
  //   },this.errorHandler);
  // }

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
  goTo(path) {
    this.router.navigate([path]);
    this.activeModal.close()
  }

  back() {
    this.invalidAmount = false;
    this.step--;
  }

  myProfile() {
    let profileModal = this.ngModal.open(MyProfileComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      keyboard: false,
    });
    profileModal.componentInstance.goToDeposits = true;
  }

  getMessages(message) {
    return this.translate.instant(message);
  }


  errorHandler(error) {
    let errors = Object.keys(error);
    errors.forEach(key => {
      let titles = Object.keys(error[key]);
      titles.forEach((err) => {
        this.alertService.error(`${key}${(error[key][err])}`);
      })
    });
  }

  selectedValue(event) {
    console.log(event);
    console.log(parseInt(event.target.innerHTML));

    this.depositSum = parseInt(event.target.innerHTML)
    this.form.patchValue({ amount: parseInt(event.target.innerHTML) })
    // this.depositForm.patchValue({ amount: parseInt(event.target.innerHTML) })

    console.log("this.depositSum: ", this.depositSum)
    console.log("this.form.controls: ", this.form.controls)

    this.valueCheck(event.target.innerHTML);
  }

  valueCheck(val) {
    console.log("val: ", val)
    if (val == 25) {
      this.show25 = true;
      this.show50 = false;
      this.show100 = false;
      this.show200 = false;
      this.show500 = false;
    }
    if (val == 50) {
      this.show50 = true;
      this.show25 = false;
      this.show100 = false;
      this.show200 = false;
      this.show500 = false;
    }
    if (val == 100) {
      this.show100 = true;
      this.show25 = false;
      this.show50 = false;
      this.show200 = false;
      this.show500 = false;
    }
    if (val == 200) {
      this.show200 = true;
      this.show25 = false;
      this.show50 = false;
      this.show100 = false;
      this.show500 = false;
    }
    if (val == 500) {
      this.show500 = true;
      this.show25 = false;
      this.show50 = false;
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
        this.balance = parseInt(this.balanceData[i].amount_cents);
        this.form.patchValue({ balanceAmount: this.balanceData[i].amount_cents });
      }
    }
    console.log("this.form.controls: ", this.form.controls)

    this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`).subscribe(paymentMethods => {
      console.log("paymentMethods: ", paymentMethods)
      this.paymentMethods = ((paymentMethods || {}).body || {}).methods || Payment_Methods.methods;
      console.log("this.paymentMethods: ", this.paymentMethods)

      this.paymentMethods = this.paymentMethods.filter((method) => {
        return method.deposit && !_.find(this.discardedMethods, { brand: method.brand, provider: method.provider });;
      });
      console.log("this.paymentMethods: ", this.paymentMethods)
    })
    // console.log("this.paymentMethods: ", this.paymentMethods)

  }

  depositValueChange(event) {
    console.log("event.target.value: ", event.target.value)

    this.depositSum = parseInt(event.target.value);
    this.form.patchValue({ amount: parseInt(event.target.value) });
    // this.depositForm.patchValue({ amount: parseInt(event.target.value) })

    // this.controls.amount = this.depositSum;
    console.log("this.controls.amount: ", this.form.controls)
    console.log("this.depositSum: ", this.depositSum)

    if (this.depositSum != 25 && this.depositSum != 50 && this.depositSum != 100 && this.depositSum != 200 && this.depositSum != 500) {
      this.show200 = false;
      this.show25 = false;
      this.show50 = false;
      this.show100 = false;
      this.show500 = false;
    }
    else {
      this.valueCheck(this.depositSum);
    }
  }

  useBonus(event) {
    console.log("bonus event: ", event.target.checked)
    this.useBonuses = event.target.checked
  }

  promocodeCheck(event) {
    var data = { "coupon_code": event.target.value }
    this.promocodeFlag = false;
    console.log("Promocode Value: ", event.target.value)
    console.log("Promocode Value: ", this.promocode)

    if (event.target.value != "") {
      this.httpService.postData(`${APIS.BONUS_PREVIEW.ACTIVATE_COUPON}`, data).subscribe((couponDetails: any) => {
        console.log("couponDetails: ", couponDetails)
        console.log("couponDetails: ", couponDetails.status)
        this.promocodeFlag = true;
        if (couponDetails.status) {
          this.promocodeMsg = couponDetails.status;
        }
      }, this.errorHandler);
    }
  }


  filterOffers(promotions) {
    this.filteredSlides = [];
    let d = new Date();
    promotions.forEach((offer) => {
      if (typeof (offer.deposit) == PROMOTION_BONUSES_TYPE.NUMBER) {
        if (offer.deposit == this.depositsCount + 1) {
          this.filteredSlides.push(offer);
        }
      } else {
        if (offer.deposit == WEEKDAYS[d.getDay()]) {
          this.filteredSlides.push(offer);
        }
        else if (offer.deposit == PROMOTION_BONUSES_TYPE.CASHBACK) {
          this.filteredSlides.push(offer);
        }
      }
    })
    console.log("this.filteredSlides: ", this.filteredSlides)
  }

}

