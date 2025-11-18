import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators, FormControl } from '@angular/forms';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AlertService, HttpService, AuthService } from 'src/app/core/services';
import { Router } from '@angular/router';
import { APIS, URLS, MESSAGES, FORM_VALIDATION, DISCARDED_PAYMENT_METHODS, REGEX, PAYMENT_CUSTOM_ROUTES, TRANSACTION_TYPES } from 'src/app/common/constants';
import { Payment_Methods } from 'src/app/core/mocks/payment-methods';
import { forkJoin } from 'rxjs';
import { MyProfileComponent } from '../../my-profile/my-profile.component';
import { environment } from 'src/environments/environment';
import * as _ from 'lodash';
import { ScriptLoaderService } from 'src/app/core/services/script.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-deposits',
  templateUrl: './deposits.component.html',
  styleUrls: ['./deposits.component.scss']
})
export class DepositsComponent implements OnInit {

  form: FormGroup;
  depositForm:FormGroup;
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
  bonusTypes=[];
  title;
  allCurrencies=[];
  playerData;
  statusData;
  group={};
  invalidAmount = false;
  encryptionScript;
  invalidAmountMessage;
  currentYear;
  selectedMethodFields=[]
  discardedMethods=DISCARDED_PAYMENT_METHODS;
  STEPS={
    AMOUNT:1,
    PAYMENT_METHODS:2,
    PAYMENT_DETAILS:3,
    STATUS:4
  }
  range = (start, stop, step) => Array.from({ length: (stop - start) / step + 1}, (_, i) => start + (i * step));
  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private httpService: HttpService,
    private router: Router,
    private activeModal: NgbActiveModal,
    private alertService:AlertService,
    private ngModal:NgbModal,
    private scriptService:ScriptLoaderService,
    private translate:TranslateService
  ) { 
    this.errorHandler=this.errorHandler.bind(this);
  }

  ngOnInit(): void {
    if (this.statusData) {
      this.step = this.STEPS.STATUS;
      return;
    } else {
      this.step=this.STEPS.AMOUNT;
    }
    this.currency = this.authService.getUserData('currency') || 'EUR';
    this.initForm();
    this.getAPIData();
  }
  /** -- function to initialize the form */
  initForm() {
    this.form = this.formBuilder.group({
      amount: ['', [Validators.required]],
      currency:[this.currency]
    });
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
        return method.deposit && !_.find(this.discardedMethods, {brand:method.brand,provider:method.provider});;
      });
      this.playerData = (res[1] || {}).body;
      this.recentUsedMethods = (res[2] || {}).body;
      this.allCurrencies=(res[4] || {}).body;
    });

    this.httpService.getData(APIS.PLAYER.DEPOSIT_BONUSES).subscribe((res) => {
      this.bonusTypes = (res || {}).body;
    });
  }

  stepSkip() {
    if(this.step==1 && this.methodData) {
      // this.processPayment(this.methodData);
      this.checkDepositMethodFields(this.methodData);
    } else {
    this.step++;
    }

  }


  /**
   * Checks if the amount is valid for selected method and send data for initiate payment processing
   * @param method 
   */
  checkDepositMethodFields(method) {
    if (this.controls.amount.value >= (+method.deposit.min) && this.controls.amount.value <= (+method.deposit.max)) {
      this.invalidAmountMessage = '';
      this.invalidAmount = false;
    if(method) {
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
    this.selectedMethod=method;
    this.selectedMethodFields=this.filterFields(method?.deposit_form_fields.fields);
    this.depositForm=this.buildForm(this.selectedMethodFields);
    if(this.selectedMethodFields.length>1) {
      this.step=this.STEPS.PAYMENT_DETAILS;
    } else {
      this.processPayment(this.form.value);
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
    this.successMessage=this.getMessages(MESSAGES.SUCCESS.REQUEST_ACCEPTED);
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
          value['value']= this.form.controls.amount.value || field?.value || '';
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
    switch(method.brand) {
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
  goTo(path) {
    this.router.navigate([path]);
    this.activeModal.close()
  }

  back() {
    this.invalidAmount = false;
    this.step--;
  }

  myProfile() {
    let profileModal=this.ngModal.open(MyProfileComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
      keyboard: false,
    });
    profileModal.componentInstance.goToDeposits=true;
  }

  getMessages(message){
    return this.translate.instant(message);
  }
 

  errorHandler(error) {
    let errors=Object.keys(error);
    errors.forEach(key => {
      let titles=Object.keys(error[key]);
      titles.forEach((err)=>{
        this.alertService.error(`${key}${(error[key][err])}`);
      })
    });
  }

}
