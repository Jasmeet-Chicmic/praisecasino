import { Component, OnInit, HostListener, ViewContainerRef, ViewChild, ComponentFactoryResolver, QueryList, AfterViewInit, ViewChildren, ChangeDetectorRef } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { AuthService, HttpService, AlertService, ModalService, SharedService } from 'src/app/core/services';
import { APIS, DEFAULT_VALUES, URLS, FORM_VALIDATION, REGEX, PAYMENT_CUSTOM_ROUTES, MESSAGES, TRANSACTION_TYPES, DISCARDED_PAYMENT_METHODS } from 'src/app/common/constants';
import { Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { UnlockEmailComponent } from '../unlock-email/unlock-email.component';
import { ConfirmationEmailComponent } from '../confirmation-email/confirmation-email.component';
import { Payment_Methods } from 'src/app/core/mocks/payment-methods';
import { MyProfileComponent } from '../../users/my-profile/my-profile.component';
import { environment } from 'src/environments/environment';
import { ReCaptchaV3Service } from 'ngx-captcha';
import { CurrencyConverterPipe } from 'src/app/core/pipes/currencyConverter.pipe';
import { ForgotPasswordComponent } from '../forgot-password/forgot-password.component';
import { DepositBonusesComponent } from '../../users/bonuses/deposit-bonuses/deposit-bonuses.component';
import { TranslateService } from '@ngx-translate/core';
import { RegisterComponent } from '../register/register.component';
import { HeaderService } from 'src/app/core/services/header.service';
import { BonusFreespinsService } from 'src/app/core/services/bonus-freespins.service';
import * as _ from 'lodash';
import { ScriptLoaderService } from 'src/app/core/services/script.service';

@Component({
  selector: 'login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, AfterViewInit {
  @ViewChildren('bonusComponent', { read: ViewContainerRef })
  bonusComponent: QueryList<ViewContainerRef>;
  form: FormGroup;
  isDeposits;
  form2: FormGroup;
  depositComponent;
  isSubmit: Boolean;
  isProcessing = false;
  bonuses = false
  empty = 0.00;
  title;
  show: Boolean = false;
  showCaptcha: Boolean = false;
  captchaVersion: Number;
  siteKey: string;
  step: number = 1;
  formHeaderText: string = "login_to_praise_casino";
  closeModal: Boolean = false;
  currency = 'EUR';
  paymentMethods = [];
  selectedPayment = {};
  playerData;
  successMessage;
  allCurrencies = [];
  bonusTypes;
  invalidAmount = false;
  invalidAmountMessage;
  selectedMethod;
  selectedMethodFields;
  group={};
  discardedMethods=DISCARDED_PAYMENT_METHODS;
  currentYear;
  depositForm;
  STEPS={
    LOGIN_FORM:1,
    AMOUNT:2,
    PAYMENT_METHODS:3,
    PAYMENT_DETAILS:4,
    STATUS:5
  }
  isLoggedIn: boolean = false;
  mobileView: string = "left";
  mobile: boolean = false;
  range = (start, stop, step) => Array.from({ length: (stop - start) / step + 1}, (_, i) => start + (i * step));
  @HostListener('window:resize', ['$event'])
  onResize(event) {
    this.mobile = (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE) ? true : false;
  }
  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private httpService: HttpService,
    private activeModal: NgbActiveModal,
    private router: Router,
    private translate: TranslateService,
    private translateService: TranslateService,
    private converCurrency: CurrencyConverterPipe,
    private reCaptchaV3Service: ReCaptchaV3Service,
    private alertService: AlertService,
    private modalService: ModalService,
    private headerService:HeaderService,
    private bonusService:BonusFreespinsService,
    private componentFactoryResolver: ComponentFactoryResolver,
    private scriptService:ScriptLoaderService,
    private cdf: ChangeDetectorRef) {
    this.errorHandler = this.errorHandler.bind(this);
  }

  ngOnInit(): void {
    if (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE) { // 768px portrait
      this.mobile = true;
    }
    // First we get the viewport height and we multiple it by 1% to get a value for a vh unit
    let vh = window.innerHeight * 0.01;
    // Then we set the value in the --vh custom property to the root of the document
    document.documentElement.style.setProperty('--vh', `${vh}px`);
    this.authService.authentication.subscribe((res) => {
      this.isLoggedIn = !!res;
    })
    this.playerSetting();
    this.initForm();
  }


  ngAfterViewInit() {
    if (this.bonusComponent.length > 0) {
      // The container already exists
      this.addBonusComponent();
    };
    this.bonusComponent.changes.subscribe(() => {
      // The container has been added to the DOM
      if (this.bonusComponent.length > 0) {
        this.addBonusComponent();
      }
    });
  }

  /**
   * Add Bonus component dynamically
   */
  private addBonusComponent() {
    const container = this.bonusComponent.first;
    const factory = this.componentFactoryResolver.resolveComponentFactory(DepositBonusesComponent);
    const ref = container.createComponent(factory);
    ref.instance.type = 'deposit';
    this.cdf.detectChanges();
  }


  /** -- function to initialize the form */
  initForm() {
    this.form = this.formBuilder.group({
      email: ['', [Validators.required, Validators.pattern(REGEX.EMAIL), Validators.maxLength(64)]],
      password: ['', [Validators.required]],
      captcha: ['', []],
    });
    this.form2 = this.formBuilder.group({
      amount: ['', [Validators.required]],
      currency: [this.currency],
    });
  }


  getAPIData() {
    this.currency = this.authService.getUserData('currency');

    // let apiCalls = [
    //   this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`),
    //   this.httpService.getData(APIS.PLAYER.DATA),
    //   this.httpService.getData(APIS.CURRENCIES)
    //   // this.httpService.getData(APIS.PAYMENTS.PAYMENT_ACCOUNTS, { kind: "deposit" }),
    //   // this.httpService.getData(APIS.USER_LIMITS),
    // ]
    
    // forkJoin(apiCalls).subscribe((res) => {
    //   this.paymentMethods = ((res[0] || {}).body || {}).methods || Payment_Methods.methods;
    //   this.paymentMethods = this.paymentMethods.filter((method) => {
    //     return method.deposit;
    //   });
    //   this.playerData = (res[1] || {}).body;
    //   this.allCurrencies = (res[2] || {}).body;
    // });
    // this.httpService.getData(APIS.PLAYER.DEPOSIT_BONUSES).subscribe((res) => {
    //   this.bonusTypes = (res || {}).body;
    //   this.bonusTypes = this.bonusTypes.filter((res) => {
    //     return res.bonuses[0].type == 'bonus'
    //   });
    // });

      this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`).subscribe(res=>{
        this.paymentMethods = ((res || {}).body || {}).methods;
        this.paymentMethods = this.paymentMethods.filter((method) => {
          return method.deposit && !_.find(this.discardedMethods, {brand:method.brand,provider:method.provider});
        });
      });
      this.headerService.userData.subscribe((data)=>{
        if(data) {
          console.log("this is player data from login ",data)
        this.playerData = data.playerData;
        this.allCurrencies = data.currencies;
        }
      })
      this.bonusService.fetchDepositBonus();
      this.bonusService.depositBonuses.subscribe((res)=>{
        if(res) {
          this.bonusTypes=res?.bonuses;
          this.bonusTypes = this.bonusTypes.filter((res) => {
            return res.bonuses[0].type == 'bonus'
          });
        }
      })
      

  }

  /** - get player settings */
  playerSetting() {
    this.httpService.getData(APIS.PLAYER.SETTINGS).subscribe(resp => {
      // TODO: Handle Response
      let config = resp.body;
      this.showCaptcha = !!config.recaptcha;
      this.siteKey = config.recaptcha;
      this.captchaVersion = config.recaptcha_version || 2;
      if (this.showCaptcha && this.captchaVersion == 3) {
        this.reCaptchaV3Service.execute(this.siteKey, '', (token) => {
          this.controls.captcha.patchValue(token);
        });
      }
    });
  }

  /** -- function to submit the form */
  onSubmit() {

    this.isSubmit = true;
    if (this.form.invalid) {
      this.validateAllFormFields(this.form);
    }
    else {
      let submitData = { user: this.form.value };
      if (this.showCaptcha && submitData.user.captcha === "") {
        submitData.user.captcha = "blank";
      }
      if (submitData.user.captcha === "") {
        delete submitData.user.captcha;
      }
      this.authService.login(submitData).subscribe( (res:any) => {
        // TODO: Handle Response)
        this.getPaymentMethods();
        let currentLang = this.translateService.currentLang;
        if(res.language && res.language != currentLang){
          // this.translateService.use(res.language).subscribe( suc => {
          //   let updatedUrl = this.router.routerState.snapshot.url.replace('/'+currentLang,'/' + res.language);
          //   this.router.navigateByUrl(updatedUrl);
          // }, err => {
          //   /** -- if error then set last language as current locale */
          //   this.translateService.use(currentLang);
          // });
        }
        this.authService.saveUserData(res);
        this.formHeaderText = "now_logged_in"
        this.step = this.STEPS.AMOUNT;
        if (this.mobile) this.mobileView = 'left';
        this.getAPIData();
        // this.realTimeService.get_config();
        // this.sharedService.setSnippetsData();
      }, (err) => {
        if (err.email) {
          if (err.email.unconfirmed) {
            this.activeModal.close();
            this.modalService.openModal(ConfirmationEmailComponent, { emailId: this.form.value.email });
          }
          else if (err.email.not_found_in_database) {
            this.alertService.error(err.email['not_found_in_database'])
          }

        }
        else if (err.password) {
          if (err.password['wrong_password']) {
            this.alertService.error(err.password['wrong_password']);
          } else if (err.password['locked']) {
            this.activeModal.close();
            this.modalService.openModal(UnlockEmailComponent, { emailId: this.form.value.email });
          } else if (err.password['limit_restrict_access']) {
            // this.alertService.error(err.password['limit_restrict_access']);
            this.activeModal.close();
            this.modalService.openModal(UnlockEmailComponent, { step: 7 });
          }
        }
      });
    }
  }

  getPaymentMethods() {
    this.httpService.getData(`${APIS.PAYMENTS.PAYMENT_METHODS}/${this.currency}`).subscribe(res=>{
      this.paymentMethods = ((res || {}).body || {}).methods;

      this.paymentMethods = this.paymentMethods.filter((method) => {
        return method.deposit && !_.find(this.discardedMethods, {brand:method.brand,provider:method.provider});
      });
    });
  }

  validateAllFormFields(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      if (control instanceof FormControl) {
        control.markAsTouched({ onlySelf: true });
      } else if (control instanceof FormGroup) {
        this.validateAllFormFields(control);
      }
    });
  }

  stepSkip(step?) {
    if (step) this.step = step; else this.step++;
    if (this.mobile) this.mobileView = "left";

  }

  stepClass(step) {
    if (this.step == this.STEPS.STATUS) {
      return 'completed step-completed';
    }
    return this.step > step ? 'completed step-completed' : (this.step == step) ? 'next disabled' : 'disabled'

  }

  stepMove(step) {
    if (this.mobile && this.step <= step) {
      this.mobileView = "right";
      this.step = step;
    }
    return;
  }

  checkShowCase(side) {
    if (this.mobile) {
      if (this.mobileView == side) {
        return true
      }
      else {
        return false;
      }
    }
    else {
      return true;
    }
  }
  close(value?) {
    if (value == 'yes' || this.isLoggedIn) {
      if (this.router.url.includes('signin')) {
        this.router.navigate(['/']);
      }
      this.activeModal.close();
      // this.location.back();
    } else {
      this.closeModal = !this.closeModal
    }
  }

  openSignUpModal() {
    this.activeModal.close();
    this.modalService.openModal(RegisterComponent);
  }

  openForgotPasswordModal() {
    this.activeModal.close();
    this.modalService.openModal(ForgotPasswordComponent);
  }


  getValue(bonus) {
    if (this.playerData) {
      let status = (this.playerData || {}).statuses.find(status => {
        return status.id == bonus.bonuses[0].conditions[0].value[0]
      });
      if (status) {
        return true;
      }
    }
    return false;
  }

  updateBonuses(event, bonus) {
    let groups = {};
    if (event.target.checked) {
      if (((this.playerData || {}).statuses || {}).length > 0) {
        groups['remove'] = [];
        groups['remove'].push(((this.playerData || {}).statuses[0] || {}).id);
      }
      groups['add'] = [];
      groups['add'].push(bonus.bonuses[0].conditions[0].value[0]);
    } else {
      groups['remove'] = [];
      groups['remove'].push(bonus.bonuses[0].conditions[0].value[0]);
    }
    this.httpService.postData(APIS.PLAYER.GROUPS, { groups: groups }).subscribe((res) => {
      this.httpService.getData(APIS.PLAYER.DATA).subscribe((res) => {
        this.playerData = (res || {}).body;
      })
    });

  }

  get controls() {
    return this.form.controls;
  }

  get depositControls() {
    return this.form2.controls;
  }

  getUrl(method) {
    switch(method.brand) {
      case 'bank':
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-banklocal.svg`;
      default:
        return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-${method.brand}.svg`;
    }
  }

  get formControls() { return this.form.controls; }


  checkDepositMethodFields(method) {
    if (this.depositControls.amount.value >= (+method.deposit.min) && this.depositControls.amount.value <= (+method.deposit.max)) {
      this.invalidAmountMessage = '';
      this.invalidAmount = false;
      this.isProcessing = true;
    if(method) {
      this.initPaymentProcessing(method);
    }
  } else {
    this.isProcessing = false;
    this.invalidAmount = true;
    if (this.depositControls.amount.value < (+method.deposit.min)) {
      this.invalidAmountMessage = this.translate.instant(FORM_VALIDATION.AMOUNT_LESS_THAN_REQUIRED);
    }
    if (this.depositControls.amount.value > (+method.deposit.max)) {
      this.invalidAmountMessage = this.translate.instant(FORM_VALIDATION.AMOUNT_EXCEEDING_LIMIT);
    }
  }
  }

      /**
   * Checks for other required fields for the selected method and moves to next step
   * @param method 
   */
  initPaymentProcessing(method) {
    this.selectedMethod=method;
    this.selectedMethodFields=this.filterFields(method?.deposit_form_fields.fields);
    this.depositForm=this.buildForm(this.selectedMethodFields);
    if(this.selectedMethodFields.length>1) {
      this.step=this.STEPS.PAYMENT_DETAILS;
    } else {
      this.processPayment(this.form2.value);
    }
  }

  /**
 * Submitting form
 */
submit() {
  let data = {...this.depositForm.value};
  let depositfields = this.selectedMethod?.deposit_form_fields;
  if (depositfields?.config) {
    if (depositfields?.config?.additional_params) {
      data = { ...data,...depositfields?.config?.additional_params, custom_routes: PAYMENT_CUSTOM_ROUTES };
    }
    if (depositfields?.config?.encrypt_attributes) {
      this.scriptService.load({ name: "encryption", src: depositfields?.config?.encryption_script_url, loaded: false }).subscribe(scriptData => {
        depositfields?.config?.encrypt_attributes.forEach(element => {
          data[element] = window['encryptData'](data[element]) || data[element];
          if (depositfields?.config?.process_url) {
            this.processPaymentWithURL(data,depositfields?.config?.process_url);
          } else {
            this.processPayment(data);
          }
        });
      })
    } else {
      if (depositfields?.config?.process_url) {
        this.processPaymentWithURL(data,depositfields?.config?.process_url);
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
processPaymentWithURL(data,url) {
  data={...data,attributes:{paymentMethodId:this.selectedMethod.id,custom_routes:PAYMENT_CUSTOM_ROUTES}};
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
  switch(paymentData.mode) {
    case 'notify': 
    this.title="Processing";
    this.successMessage=this.getTranslatedText(MESSAGES.SUCCESS.REQUEST_ACCEPTED);
    this.step=this.STEPS.STATUS;
      break;

    case 'redirect':
      window.location.href = paymentData.url;
      break;

    case 'page_redirect':
      let formData=new FormData();
      formData.append("params",paymentData.options.data.params);
      this.httpService.post(paymentData.options.url,formData).subscribe(paymentDetails=>{
        console.log(paymentDetails);
      });
  }
}


/**
 * Filtering deposit method form fields data
 * @param fields 
 */
  filterFields(fields){ 
    let fieldsArray=[];
    fields.forEach(field => {
      let value={};
      value['field']=field.field;
      value['value']=field?.value || '';
      if(field?.html_content) {
        fieldsArray.push(field);
      } else {
      switch(field.field) {
        case 'amount':
          value['label']="Amount"
          value['type']="number";
          value['step']=field.step;
          value['validations']= {min:field?.min || null, max:field?.max || null};
          value['value']= this.depositControls.amount.value || field?.value || '';
          break;
        case 'email':
          value['label']="Email"
          value['type']="text";
          value['validations']={pattern: REGEX.EMAIL}
          break;
        case 'service':
          value['label']="Services"
          value['type']='select';
          // value['validations']={required:true};
          value['options']=field?.options;
          break;
        case 'phone' || 'phoneNumber':
          value['label']="Phone Number"
          value['type']='text',
          value['validations']={
            pattern: REGEX.ONLY_DIGITS,
            maxLength: 16,
            minLength: 5
          };
          break;
        case 'encCreditcardNumber':
          value['label']="Card Number"
          value['type']=field.type,
          value['validations']={
            required: true,
          }
          break;
        case 'cardHolder':
          value['label']="Card Holder"
          value['type']=field.type,
          value['validations']={
            required: true,
          }
          break;
        case 'expiry_date':
          value['label']="Expiry Date"
          value['type']=field.type,
          value['validations']={
            required: true,
          }
          value['month']=field.month_field;
          value['year']=field.year_field
          value['show_full_year']=field.show_full_year
          break;
        case 'cvv':
          value['label']="Cvv"
          value['type']='cvv';
          value['validations']={
            minLength:3,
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
        if(item.field) {
          if(item.field=='expiry_date') {
            let subgroup={};
            subgroup[item.month] = new FormControl('', this.getValidators(item.validations));
            subgroup[item.year] = new FormControl('', this.getValidators(item.validations));
            this.group[item.field]=new FormGroup(subgroup)
          } else {
            this.group[item.field] = new FormControl(item?.value|| '', this.getValidators(item.validations));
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
    if(validations) {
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

  // selectPaymentmethod(method) {
  //   this.selectedPayment = Object.assign({}, method);
  //   if (this.depositControls.amount.value >= (+method.deposit.min) && this.depositControls.amount.value <= (+method.deposit.max)) {
  //     this.invalidAmount = false;
  //     this.invalidAmountMessage = '';
  //     this.isProcessing = true;
  //     let data = {
  //       amount: this.depositControls.amount.value,
  //       currency: this.currency,
  //       payment_action: "deposit",
  //       payment_method: method.id,
  //       //TODO: for handling deposits payment
  //       // custom_routes: {
  //       //   failure_url: "https://praisecasino.casino-backend.com/payment/failure",
  //       //   pending_url: "https://praisecasino.casino-backend.com/payment/pending",
  //       //   success_url: "https://praisecasino.casino-backend.com/payment/success",
  //       //   support_url: "/support",
  //       // }
  //     }

  //     this.httpService.postData(APIS.PAYMENTS.PAYMENT_PROCESSING, data).subscribe((paytmentDetails) => {
  //       this.initPayment(paytmentDetails);
  //       // this.activeModal.close();
  //       // this.router.navigate(['/payment/success']);
  //     }, this.errorHandler);

  //   } else {
  //     this.invalidAmount = true;
  //     if (this.depositControls.amount.value < (+method.deposit.min)) {
  //       this.invalidAmountMessage = this.translateService.instant(FORM_VALIDATION.AMOUNT_LESS_THAN_REQUIRED);
  //     }
  //     if (this.depositControls.amount.value > (+method.deposit.max)) {
  //       this.invalidAmountMessage = this.translateService.instant(FORM_VALIDATION.AMOUNT_EXCEEDING_LIMIT);
  //     }
  //   }
  // }

  // initPayment(paymentData) {
  //   switch (paymentData.mode) {
  //     case 'notify':
  //       this.title = paymentData.status;
  //       this.successMessage = "Your request has been been recieved and requires approval. <br/> We will process it as fast as possible";
  //       this.stepSkip();
  //       break;

  //     case 'redirect':
  //       window.location.href = paymentData.url;
  //       break;

  //     case 'page_redirect':
  //       let formData = new FormData();
  //       formData.append("params", paymentData.options.data.params);
  //       this.httpService.post(paymentData.options.url, formData).subscribe(paymentDetails => {
  //       });
  //   }
  // }

  // continue(method) {
  //   let data = {
  //     amount: this.depositControls.amount.value,
  //     currency: this.currency,
  //     payment_action: "deposit",
  //     payment_method: method.id,
  //     //TODO: for handling deposits payment
  //     // custom_routes: {
  //     //   failure_url: "https://praisecasino.casino-backend.com/payment/failure",
  //     //   pending_url: "https://praisecasino.casino-backend.com/payment/pending",
  //     //   success_url: "https://praisecasino.casino-backend.com/payment/success",
  //     //   support_url: "/support",
  //     // }
  //   }
  //   this.httpService.postData(APIS.PAYMENTS.PAYMENT_PROCESSING, data).subscribe((paymentDetails) => {
  //     // this.step=3;
  //     this.initPayment(paymentDetails);
  //   }, this.errorHandler);
  // }

  goTo(path) {
    this.router.navigate([path]);
    this.activeModal.close();
  }

  getMaxAmount(bonus) {
    let obj = bonus.bonuses[0].attributes[0].value.default.find(value => {
      return value.currency == this.currency;
    });
    if (obj) {
      return this.converCurrency.transform(obj.amount_cents, [this.currency, this.allCurrencies]);
    }
    return this.converCurrency.transform(bonus.bonuses[0].attributes[0].value.default[0]?.amount_cents, [this.currency, this.allCurrencies]);
  }

  back() {
    this.invalidAmount = false;
    this.step--;
  }

  getCurrencyTransformation(value, currency) {
    return this.converCurrency.transform(value, [currency, this.allCurrencies]);
  }

  myProfile() {
    this.modalService.openModal(MyProfileComponent, { goToDeposits: true });
  }

  getTranslatedText(text) {
    return this.translateService.instant(text);

  }

  getExpiryYear(method){
    if(!method.show_full_year) {
      this.currentYear=+(new Date().getFullYear().toString().substr(-2));
    } else {
      this.currentYear=+(new Date().getFullYear())
    }
    let range=this.range(this.currentYear, this.currentYear+15,1);
    return range;

  }

  errorHandler(error) {
    this.isProcessing = false;
    let errors = Object.keys(error);
    errors.forEach(key => {
      let titles = Object.keys(error[key]);
      titles.forEach((err) => {
        this.alertService.error(`${(error[key][err])}`);
      })
    });
  }
}
