import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { AlertService, HttpService } from 'src/app/core/services';
import { APIS } from 'src/app/common/constants';
import { HeaderService } from '../../../../core/services/header.service';

@Component({
  selector: 'app-add-balance-wallet',
  templateUrl: './add-balance-wallet.component.html',
  styleUrls: ['./add-balance-wallet.component.scss']
})
export class AddBalanceWalletComponent implements OnInit {

  allCurrencies;
  userCurrencies = [];
  existingAccounts;
  // selectedCurrency;


  constructor(private activeModal: NgbActiveModal, private httpService: HttpService, private alertService: AlertService, private headerService: HeaderService) {
    this.errorHandler = this.errorHandler.bind(this);
  }

  ngOnInit(): void {
    console.log("this.allCurrencies: ", this.allCurrencies)
    console.log("this.allCurrencies: ", this.allCurrencies[0])
    console.log("this.allCurrencies: ", this.allCurrencies[0].code)
    console.log("this.existingAccounts: ", this.existingAccounts)
    console.log("this.existingAccounts: ", this.existingAccounts[0].currency)

    this.userCurrencies = [];
    // this.userCurrencies = this.allCurrencies;
    console.log("this.userCurrencies: ", this.userCurrencies)

    for (var i = 0; i < this.allCurrencies.length; i++) {
      for (var j = 0; j < this.existingAccounts.length; j++) {
        if (this.allCurrencies[i].code == this.existingAccounts[j].currency) {
          this.allCurrencies.splice(i, 1);
        }
        // else {
        //   this.userCurrencies.push(this.allCurrencies[i]);
        // }
      }
    }
    this.userCurrencies = this.allCurrencies
    console.log("this.userCurrencies: ", this.userCurrencies)

  }

  @Output() response = new EventEmitter<boolean>();
  // @Output() selectedCurrency = new EventEmitter<boolean>();

  errorHandler(error) {
    let errors = Object.keys(error);
    errors.forEach(key => {
      let titles = Object.keys(error[key]);
      titles.forEach((err) => {
        this.alertService.error(`${key}${(error[key][err])}`);
      })
    });
  }

  close(value) {
    console.log("close modal", value);
    if (value == 'yes') {
      this.activeModal.close();
    }
    else {
      this.response.emit(false);
    }
  }

  selectedCurrencyCode;
  selectedCurrency(currency) {
    console.log("curr: ", currency)
    this.selectedCurrencyCode = currency.code;

  }

  addCurrency() {

    console.log("curr: ", this.selectedCurrencyCode)

    // console.log("curr: ", currency)
    var data = { "currency": this.selectedCurrencyCode }

    this.httpService.postData(`${APIS.PLAYER.ACCOUNTS}`, data).subscribe((accountDetails: any) => {
      console.log("accountDetails: ", accountDetails)
      this.headerService.newAccountAdded(data);

    }, this.errorHandler);

    // this.selectedCurrency.emit(currency);
    this.activeModal.close('yes');
  }

}


