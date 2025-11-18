// import { Component, OnInit } from '@angular/core';
import { Component, OnInit, HostListener, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpService, AlertService, RealTimeService, ModalService, AuthService } from 'src/app/core/services';
import { APIS, DEFAULT_VALUES, USER_DETAILS } from 'src/app/common/constants';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import * as moment from 'moment';
import * as _ from 'lodash';
import { environment } from 'src/environments/environment';
import { TranslateService } from '@ngx-translate/core';
import { WalletdepositComponent } from './walletdeposit/walletdeposit.component';
import { WalletwithdrawComponent } from './walletwithdraw/walletwithdraw.component';
import { AddBalanceWalletComponent } from '../bonuses/add-balance-wallet/add-balance-wallet.component';
import { HeaderService } from '../../../core/services/header.service';

@Component({
  selector: 'app-wallet',
  templateUrl: './wallet.component.html',
  styleUrls: ['./wallet.component.scss']
})
export class WalletComponent implements OnInit {

  // constructor() { }
  goToDeposits;
  goToLimits;
  bonusHistory;
  bonuses;
  limitsAdvancedMode: boolean;
  coolOffAdvancedMode: boolean;
  // profileForm: FormGroup;
  limitForm: FormGroup;
  betsData = [];
  closeModal: Boolean = false;
  @Input() profileEdit: boolean = false;
  show30: boolean = false;
  show60: boolean = false;
  show90: boolean = false;
  title: string = "Balance";
  accounts_types: any = ['deposit', 'loss', 'wager'];
  accounts_periods: any = ['day', 'week', 'month'];
  bonusHistoryStages = ["lost", "canceled", "expired", "wager_done"];
  allCurrencies = [];
  transactionHistory = [];
  history = [];
  profile: any;
  activeTab;
  limitSuccess: boolean = false;
  realityLimitSuccess: boolean = false;
  timeOutLimitSuccess: boolean = false;
  selfExclusionLimitSuccess: boolean = false;
  fields: any;
  hide: any = {};
  currentRealityCheckTime: number;
  showSidebar: boolean;
  balance;
  selectedCurrency;
  empty = "0";
  // bonusAmount = 0;

  UserDetails = { ...USER_DETAILS };

  @HostListener('window:resize', ['$event'])
  onResize(event) {
    if (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE && this.showSidebar == undefined) {
      this.showSidebar = true;
    }
    else if (window.innerWidth > DEFAULT_VALUES.MOBILE_SIZE && this.showSidebar != undefined) {
      this.showSidebar = undefined;
    }
  }
  constructor(
    private formBuilder: FormBuilder,
    private httpService: HttpService,
    private alertService: AlertService,
    private activeModal: NgbActiveModal,
    private realTimeService: RealTimeService,
    private translate: TranslateService,
    private modalService: ModalService,
    private headerService: HeaderService,
    private authService: AuthService,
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

    console.log("this.balance: ", this.balance)
    console.log("this.balance: ", this.balance.length)
    console.log("selectedCurrency : ", this.selectedCurrency)


    console.log("this.balance1: ", this.balance)

    this.headerService.isUpdateAccount.subscribe(res => {
      if (res) {

        console.log("New acc added: ", res)
        console.log("http.service: ", this.httpService.getData(APIS.PLAYER.ACCOUNTS))
        this.httpService.getData(APIS.PLAYER.ACCOUNTS).subscribe(data => {
          console.log("data: ", data)
          this.balance = data.body;
          this.selectedCurrency = this.authService.getUserData(USER_DETAILS.Currency);

        })
        console.log("New acc added new data: ", this.balance)

      }
    })

    this.selectedCurrency = this.authService.getUserData(USER_DETAILS.Currency);

    for (var i = 0; i < this.balance.length; i++) {
      if (this.selectedCurrency == this.balance[i].currency) {
        this.balance[i].selected = true;
      }
      else {
        this.balance[i].selected = false;
      }
    }

  }

  initProfileForm() {
    this.httpService.getData(APIS.PLAYER.FIELDS).subscribe(resp => {
      console.log("API RESP:GET player_fields", resp);
      this.fields = resp.body.fields.filter(f => resp.body.contexts.edition.includes(f.field));
      this.hide = {};
      console.log(this.fields);
    });
    this.httpService.getData(APIS.PLAYER.DATA).subscribe(resp => {
      this.profile = resp.body;

      this.httpService.getData(APIS.PAYMENTS.HISTORY).subscribe((res) => {
        this.transactionHistory = res.body.reverse();
      })
      this.httpService.getData(APIS.PLAYER.BONUSES).subscribe((res) => {
        this.bonuses = res.body.reverse();
        this.filterBonusHistory(this.bonuses)
      });
      this.httpService.getData(APIS.CURRENCIES).subscribe((res) => {
        this.allCurrencies = res.body;

        for (var i = 0; i < this.balance.length; i++) {
          for (var j = 0; j < this.allCurrencies.length; j++) {
            if (this.balance[i].currency == this.allCurrencies[j].code) {
              this.balance[i].currencySymbol = this.allCurrencies[j].symbol;
              break;
            }
          }
        }
      });
      this.httpService.getData(APIS.PLAYER.GAMES).subscribe((res) => {
        this.betsData = res.body;
        // this.betsData=GAMES_DATA;
        console.log("this.transactionHistory: ", this.transactionHistory)
        console.log("this.bonuses: ", this.bonuses)
      })
      // this.initAccountLimitData();

    });

  }

  filterBonusHistory(bonuses) {
    this.bonuses = _.filter(bonuses, (bonus) => {
      return this.bonusHistoryStages.indexOf(bonus.stage) >= 0
    });
    this.activeTab = 'bonus';
    this.getHistory('30');
  }

  getHistory(days) {
    let date;
    if (days == '30') {
      this.show30 = true;
      this.show60 = this.show90 = false;
      date = moment().subtract(30, 'days');
    }
    else if (days == '60') {
      this.show60 = true;
      this.show30 = this.show90 = false;
      date = moment().subtract(60, 'days');
    }
    else if (days == '90') {
      this.show90 = true;
      this.show30 = this.show60 = false;
      date = moment().subtract(90, 'days');
    }
    if (this.activeTab == "history") {
      this.history = this.transactionHistory.filter((res) => {
        let givenDate = moment(new Date(res.created_at));
        return givenDate.isAfter(date);
      });
    }
    // if (this.activeTab == "bonus") {
    //   this.bonusHistory = this.bonuses.filter((res) => {
    //     let givenDate = moment(new Date(res.created_at));
    //     return givenDate.isAfter(date);
    //   });
    // }
    // if (this.activeTab == 'receipts') {

    // }
  }
  advancedMode(event, type) {
    if (event.target.checked) {
      if (type == 'limit')
        this.limitsAdvancedMode = true;
      if (type == 'coolOff')
        this.coolOffAdvancedMode = true;
    } else {
      this.coolOffAdvancedMode = false;
      this.limitsAdvancedMode = false;
    }
  }

  changeTab($event, customTitle?) {

    var playerAccounts
    switch ($event.target.hash) {
      case '#nav-balance': {
        this.activeTab = 'balance';
        this.httpService.getData(APIS.PLAYER.ACCOUNTS).subscribe((res) => {
          playerAccounts = res.body;
          console.log("playerAccounts: ", playerAccounts)
          this.balance = playerAccounts;

          for (var i = 0; i < this.balance.length; i++) {
            if (this.selectedCurrency == this.balance[i].currency) {
              this.balance[i].selected = true;
            }
            else {
              this.balance[i].selected = false;
            }
          }
          // this.balance[0].selected = true;

        });
        break;
      }
      case '#nav-deposit': {
        // this.selectedCurrency = this.authService.getUserData("currency");
        this.activeTab = 'deposit'; break;
      }
      case '#nav-withdrawal': {
        // this.selectedCurrency = this.authService.getUserData("currency");
        this.activeTab = 'withdrawal'; break;
      }
      case '#nav-history': {
        this.httpService.getData(APIS.PAYMENTS.HISTORY).subscribe((res) => {
          this.transactionHistory = res.body.reverse();
        })
        this.activeTab = 'history'; break;
      }

    }
    this.limitSuccess = false;
    this.title = customTitle ? customTitle : $event.target.text;
    if (typeof this.showSidebar === "boolean") {
      this.showSidebar = false;
    }
    this.getHistory('30');
  }

  changeTabToDeposit() {
    this.goToDeposits = true;
    console.log("change to deposit")
    this.activeTab = 'deposit';
    this.title = 'deposit'
  }

  makeDefault(event, account, index) {
    console.log("event: ", event)
    console.log("account: ", account)
    console.log("index: ", index)

    this.balance[index].selected = true;
    this.selectedCurrency = this.balance[index].currency;
    console.log("this.balance: ", this.balance)

    for (var i = 0; i < this.balance.length; i++) {
      if (i != index) {
        this.balance[i].selected = false;
      }
    }
    // var accountArray = [];

    // accountArray.push(account)

    console.log("this.authService.getUserData(key)1: ", this.authService.getUserData(this.UserDetails.Currency))
    this.authService.setUserData(this.UserDetails.Currency, this.balance[index].currency);
    console.log("this.authService.getUserData(key)2: ", this.authService.getUserData(this.UserDetails.Currency))

    this.headerService.headerBalanceUpdate(this.balance);
    console.log("this.balance: ", this.balance)

  }

  close(value?) {
    if (!this.profileEdit || this.limitSuccess) {
      this.activeModal.close();
    }
    else {
      this.closeModal = !this.closeModal;
    }
  }

  getStatus(status, finishedAt) {
    if (!status && finishedAt) {
      return 'Discarded';
    }
    else if (!status && !finishedAt) {
      return 'Pending'
    }
    else {
      return 'Completed'
    }
  }

  addNewCurrency() {
    // var existingAccounts = [];
    // existingAccounts.push(this.balance);
    // console.log("existing acc: ", existingAccounts)
    this.modalService.openModal(AddBalanceWalletComponent, { "allCurrencies": this.allCurrencies, "existingAccounts": this.balance })
    //curr[i].code
  }

}
