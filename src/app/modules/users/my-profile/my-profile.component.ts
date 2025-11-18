import { Component, OnInit, HostListener, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpService, AlertService, RealTimeService } from 'src/app/core/services';
import { APIS, DEFAULT_VALUES } from 'src/app/common/constants';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import * as moment from 'moment';
import * as _ from 'lodash';
import { environment } from 'src/environments/environment';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-my-profile',
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.scss']
})
export class MyProfileComponent implements OnInit {
  goToDeposits;
  goToLimits;
  bonusHistory;
  bonuses;
  limitsAdvancedMode: boolean;
  coolOffAdvancedMode: boolean;
  profileForm: FormGroup;
  limitForm: FormGroup;
  betsData=[];
  closeModal: Boolean = false;
  @Input() profileEdit: boolean = false;
  show30:boolean=false;
  show60:boolean=false;
  show90:boolean=false;
  title: string = "My Profile";
  accounts_types:any = ['deposit', 'loss', 'wager'];
  accounts_periods:any = ['day', 'week', 'month'];
  bonusHistoryStages = [ "lost", "canceled", "expired", "wager_done"];
  allCurrencies=[];
  limitData :any={};
  allLimits: any;
  transactionHistory=[];
  history=[];
  profile:any;
  activeTab;
  limitSuccess: boolean= false;
  realityLimitSuccess: boolean = false;
  timeOutLimitSuccess: boolean = false;
  selfExclusionLimitSuccess: boolean = false;
  fields: any;
  hide:any = {};
  currentRealityCheckTime: number;
  showSidebar:boolean;
  @HostListener('window:resize', ['$event'])
  onResize(event) {
    if(window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE && this.showSidebar == undefined){
      this.showSidebar =  true;
    }
    else if(window.innerWidth > DEFAULT_VALUES.MOBILE_SIZE && this.showSidebar != undefined){
      this.showSidebar = undefined;
    }
  }
  constructor(
    private formBuilder: FormBuilder,
    private httpService: HttpService,
    private alertService: AlertService,
    private activeModal: NgbActiveModal,
    private realTimeService: RealTimeService,
    private translate:TranslateService
    ) { }

  ngOnInit(): void {
    if (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE) {
      this.showSidebar = true;
    }
        // First we get the viewport height and we multiple it by 1% to get a value for a vh unit
        let vh = window.innerHeight * 0.01;
        // Then we set the value in the --vh custom property to the root of the document
        document.documentElement.style.setProperty('--vh', `${vh}px`);
    this.initProfileForm();
    this.initLimitForm();
    this.subscribeRealTimeData();
  }

  initProfileForm(){
    this.httpService.getData(APIS.PLAYER.FIELDS).subscribe(resp => {
      console.log("API RESP:GET player_fields",resp);
      this.fields = resp.body.fields.filter(f => resp.body.contexts.edition.includes(f.field));
      this.hide = {};
      console.log(this.fields);
    });
    this.httpService.getData(APIS.PLAYER.DATA).subscribe(resp => {
      this.profile = resp.body;
      this.profileForm = this.formBuilder.group({
        email: [this.profile.email, [Validators.required, Validators.email]],
        mobile_phone: [this.profile.mobile_phone, [Validators.required ]],
        address: [this.profile.address, [Validators.required ]],
        postal_code: [this.profile.postal_code],
        city: [this.profile.city, [Validators.required ]],
        receive_sms_promos: [this.profile.receive_sms_promos, [Validators.required ]],
        receive_promos: [this.profile.receive_promos, [Validators.required ]]
      });
      this.httpService.getData(APIS.PAYMENTS.HISTORY).subscribe((res)=>{
        this.transactionHistory=res.body.reverse();
      })
      this.httpService.getData(APIS.PLAYER.BONUSES).subscribe((res)=>{
        this.bonuses=res.body.reverse();
        this.filterBonusHistory(this.bonuses)
      });
      this.httpService.getData(APIS.CURRENCIES).subscribe((res)=>{
        this.allCurrencies=res.body;
      });
      this.httpService.getData(APIS.PLAYER.GAMES).subscribe((res)=>{
        this.betsData=res.body;
        // this.betsData=GAMES_DATA;
      })
      this.initAccountLimitData();
    });
  }

  getImageURL(identifier: string) {
    return `${environment.imgBaseURL}/i/s3/${identifier}.png`;
  }


  checkField(field){
    let f = this.fields.find(f => f.field == field);
    if(f){
      if( f.once_set && ( !this.profile[field] || this.profile[field] == "")){
         return false
      }
      else{
        return f.once_set;
      }
    }
    else{
      this.hide[field] = true;
      return false;
    }
  }

  filterBonusHistory(bonuses) {
    this.bonuses=_.filter(bonuses, (bonus)=> {
      return this.bonusHistoryStages.indexOf(bonus.stage) >= 0
    });
    this.activeTab='bonus';
    this.getHistory('30');
  }

  onRecieptTabChange() {
  }

  getHistory(days) {
    let date;
    if(days=='30') {
      this.show30=true;
      this.show60=this.show90=false;
      date=moment().subtract(30, 'days');
    }
    else if(days=='60'){
      this.show60=true;
      this.show30=this.show90=false;
      date=moment().subtract(60, 'days');
    } 
    else if(days=='90') {
      this.show90=true;
      this.show30=this.show60=false;
      date=moment().subtract(90, 'days');
    }
    if(this.activeTab=="history") {
    this.history=this.transactionHistory.filter((res)=>{
      let givenDate= moment(new Date(res.created_at));
      return givenDate.isAfter(date);
    });
  } 
  if(this.activeTab=="bonus") {
    this.bonusHistory=this.bonuses.filter((res)=>{
      let givenDate= moment(new Date(res.created_at));
      return givenDate.isAfter(date);
    });
  }
  if(this.activeTab=='receipts') {

  }
  }

  updateProfile() {
    this.profileEdit=false;
      this.httpService.getData(APIS.PLAYER.DATA).subscribe(resp => {
        this.profile = resp.body;
        this.profileForm.controls.email.setValue(this.profile?.email);
        this.profileForm.controls.mobile_phone.setValue(this.profile?.mobile_phone);
        this.profileForm.controls.address.setValue(this.profile?.address);
        this.profileForm.controls.postal_code.setValue(this.profile?.postal_code);
        this.profileForm.controls.city.setValue(this.profile?.city);
        this.profileForm.controls.receive_sms_promos.setValue(this.profile?.receive_sms_promos);
        this.profileForm.controls.receive_promos.setValue(this.profile?.receive_promos);
        });
  }

  advancedMode(event,type){
      if(event.target.checked){
        if(type=='limit')
        this.limitsAdvancedMode=true;
        if(type=='coolOff')
        this.coolOffAdvancedMode=true;
      } else {
        this.coolOffAdvancedMode=false;
        this.limitsAdvancedMode=false;
      }
  }

  changeTab($event, customTitle?){
    switch ($event.target.hash) {
      case '#nav-exclusion': this.updateFormPeriodValue('selfexclusion'); break;
      case '#nav-timeout': this.updateFormPeriodValue('coolingoff'); break;
      case '#nav-reality': this.updateFormPeriodValue('reality_check'); break;
      case '#nav-history': this.activeTab='history'; break;
      case '#nav-receipt': this.activeTab='receipts'; break;
    }
    this.limitSuccess = false;
    this.title = customTitle ? customTitle : $event.target.text;
    if(typeof this.showSidebar === "boolean"){
      this.showSidebar = false;
    }
    this.getHistory('30');
  }

  updateFormPeriodValue(limitType) {
    if(this.allLimits){
      let limit = this.allLimits.find(obj => obj.type == limitType);
      if(limit){
        this.limitForm.controls.period.patchValue(limit.period);
        if(limitType == "reality_check"){
          this.currentRealityCheckTime = limit.period;
        }
      }
      else{
        this.limitForm.controls.period.patchValue('');
      }
    }
  }
  close(value?) {
    if( !this.profileEdit || this.limitSuccess){
      this.activeModal.close();
    }
    else{
      this.closeModal = !this.closeModal;
    }
  }

  changeReceiptsTab(tab) {
    this.activeTab=tab;
    this.getHistory('30');
  }

  getStatus(status, finishedAt) {
    if(!status && finishedAt) {
      return 'Discarded';
    }
    else if(!status && !finishedAt) {
      return 'Pending'
    }
    else {
      return 'Completed'
    }
  }

  initAccountLimitData(){
    this.httpService.getData(APIS.USER_LIMITS).subscribe(resp => {
      console.log("API RESP:GET",APIS.USER_LIMITS,resp);
      this.allLimits = resp.body;
      /** --set initial data for deposit, loss and wager limit */
      this.accounts_types.forEach(type => {
        this.accounts_periods.forEach(period => {
          if(!this.limitData[type]) this.limitData[type] = {}; 
          this.limitData[type][period] = resp.body.filter(obj => obj.period == period && obj.type == type);
          if( !this.limitData[type][period].length){
            this.limitData[type][period] = [{ type: type, period: period, currency: this.profile.currency }];
          }
        });
      });
    });
  }

  initLimitForm() {
    this.limitForm = this.formBuilder.group({
      period : ['', [Validators.required ]]
    });
  }

  get formControls() { return this.profileForm.controls; };

  changePeriod(event){
    this.limitForm.controls.period.patchValue(event.target.value);
  }

  submitProfile(){
    if (this.profileForm.invalid) {
      console.log(this.formControls);
      return;
    }
    /** -- check is user change form manually or not */
    let notEditableField = this.fields.filter(f => f.once_set && this.profile[f.field] && this.profile[f.field] != "" && this.profileForm.value[f.field]).find(f => this.profile[f.field] != this.profileForm.value[f.field]);
    if(notEditableField){
      return;
    }
    
    let sendData = {context: "edition", player: this.profileForm.value};
    this.httpService.putData(APIS.PLAYER.DATA, sendData).subscribe(resp => {
      this.httpService.getData(APIS.PLAYER.DATA).subscribe(resp => {
        this.profile = resp.body;
      });
      this.profileEdit = false;
    }, error =>{
        if(error.base && error.base.update_was_not_performed){
          this.alertService.error(error.base.update_was_not_performed);
        }
    });
  }

  getTranslatedText(text) {
    return this.translate.instant(text);

  }

  submitLimitForm(limitType) {
    if (this.limitForm.invalid) {
      console.log(this.limitForm.controls);
      return;
    }
    let sendData = { user_limit: {
      period: this.limitForm.value.period,
      type: limitType
    }};
    this.httpService.postData(APIS.USER_LIMITS,sendData).subscribe(resp => {
      console.log(`limit api resp ${limitType}-->`, resp);
      this.initAccountLimitData();
      if(limitType == "reality_check"){
        this.currentRealityCheckTime = this.limitForm.value.period;
      }
      if(limitType=='selfexclusion'){
        this.selfExclusionLimitSuccess=true;
      }
      if(limitType=='coolingoff'){
        this.timeOutLimitSuccess=true;
      }
      this.limitSuccess = true;
    }, error => {
      if(error.base && error.base.can_not_change_limit_expires_less_than_7_days){
        this.alertService.error(error.base.can_not_change_limit_expires_less_than_7_days);
      }
      console.log(`limit api error ${limitType}-->`, error);
    })
  }
  subscribeRealTimeData(){
    this.realTimeService.subscribe('game_limits#', (resp) => {
      console.log("Real time channel game_limits", resp);
      if (resp.data.reason == 'trigger_reality_check') {
      } else {
      }
    });
    this.realTimeService.subscribe('bonuses_changes#', (resp) => {
      console.log("Real time channel bonuses_changes", resp);
    });
    this.realTimeService.subscribe('payments_changes#', (resp) => {
      console.log("Real time channel payments_changes", resp);
    });
  }
}