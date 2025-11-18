import { Component, OnInit, Input } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { AuthService, HttpService, AlertService } from 'src/app/core/services';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Router } from '@angular/router';
import { APIS, URLS, FORM_VALIDATION, MESSAGES, PAYMENT_CUSTOM_ROUTES } from 'src/app/common/constants';
import { Payment_Methods } from 'src/app/core/mocks/payment-methods';
import { forkJoin } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TranslateService } from '@ngx-translate/core';

@Component({
    selector: 'withdraw',
    templateUrl: './withdraw.component.html',
    styleUrls: ['./withdraw.component.scss']
})
export class WithdrawComponent implements OnInit {
    
    form: FormGroup;
    @Input() methodData:any;
    step = 1;
    currency = 'EUR';
    paymentMethods = [];
    recentUsedMethods = [];
    successMessage;
    title;
    allCurrencies=[];
    playerData;
    statusData;
    invalidAmount = false;
    invalidAmountMessage;
    constructor(
        private formBuilder: FormBuilder,
        private authService: AuthService,
        private httpService: HttpService,
        private router: Router,
        private activeModal: NgbActiveModal,
        private alertService:AlertService,
        private translate:TranslateService
        ) { 
            this.errorHandler=this.errorHandler.bind(this);
        }
        
        ngOnInit(): void {
            if (this.statusData) {
                this.step = 3;
                return;
            }
            this.currency = this.authService.getUserData('currency');
            this.initForm();
            this.getAPIData();
        }
        /** -- function to initialize the form */
        initForm() {
            this.form = this.formBuilder.group({
                amount: ['', [Validators.required]]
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
                this.paymentMethods = this.paymentMethods.filter((method) => {
                    return method.cashout;
                });
                this.playerData = (res[1] || {}).body;
                this.recentUsedMethods = (res[2] || {}).body;
                this.allCurrencies=(res[4] || {}).body;
            });
        }
        stepSkip() {
            if(this.step==1 && this.methodData) {
                this.processPayment(this.methodData);
            } else {
                this.step++;
            }
            
        }
        
        close(value?) {
            this.activeModal.close();
        }
        
        get controls() {
            return this.form.controls;
        }
        
        getUrl(method) {
            return `${environment.imgBaseURL}${URLS.PAYMENT_LOGO}/${method.provider}-${method.brand}.svg`;
        }
        
        get formControls() { return this.form.controls; }
        
        
        processPayment(method) {
            console.log("check withdaw",method);
            if (this.controls.amount.value >= (+method.cashout.min) && this.controls.amount.value <= (+method.cashout.max)) {
                this.invalidAmountMessage = '';
                this.invalidAmount = false;
                let data = {
                    amount: this.controls.amount.value,
                    currency: this.currency,
                    payment_action: "cashout",
                    payment_method: method.id,
                    //TODO: for handling deposits payment
                    custom_routes:PAYMENT_CUSTOM_ROUTES
                }
                
                
                this.httpService.postData(`${APIS.PAYMENTS.PAYMENT_PROCESSING}`, data).subscribe((paymentDetails:any) => {
                    this.initPayment(paymentDetails);
                    // this.activeModal.close();
                    // this.router.navigate(['/payment/success']);
                },this.errorHandler);
                
            } else {
                this.invalidAmount = true;
                if (this.controls.amount.value < (+method.cashout.min)) {
                    this.invalidAmountMessage = this.getMessages(FORM_VALIDATION.AMOUNT_LESS_THAN_REQUIRED);
                }
                if (this.controls.amount.value > (+method.cashout.max)) {
                    this.invalidAmountMessage = this.getMessages(FORM_VALIDATION.AMOUNT_EXCEEDING_LIMIT);
                }
            }
            
        }
        
        initPayment(paymentData) {
            console.log("paymentData.mode-->",paymentData.mode);
            switch(paymentData.mode) {
                case 'notify': 
                this.title="Processing";
                this.successMessage= this.getMessages(MESSAGES.SUCCESS.REQUEST_ACCEPTED);
                this.step=3;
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
        
        back() {
            this.invalidAmount = false;
            this.step--;
        }

        getMessages(message) {
            return this.translate.instant(message);
        }
        
        errorHandler(error) {
            let errors=Object.keys(error);
            errors.forEach(key => {
                let titles=Object.keys(error[key]);
                titles.forEach((err)=>{
                    this.alertService.error(`${(error[key][err])}`);
                })
            });
        }
        
    }
    