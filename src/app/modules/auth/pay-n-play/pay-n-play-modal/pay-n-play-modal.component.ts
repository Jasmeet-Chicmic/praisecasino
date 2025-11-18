import { Component, OnInit, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { FormBuilder, FormGroup, FormControl, Validators } from '@angular/forms';
import { HttpService } from 'src/app/core/services';

@Component({
  selector: 'app-pay-n-play-modal',
  templateUrl: './pay-n-play-modal.component.html',
  styleUrls: ['./pay-n-play-modal.component.scss']
})
export class PayNPlayModalComponent implements OnInit {

  title;
  data;
  formData;
  apiUrl;
  group={};
  form:FormGroup
  constructor(
    private activeModal: NgbActiveModal,
    private fb:FormBuilder,
    private httpService:HttpService,
    ) { }

  ngOnInit(): void {
    console.log("data",this.title,this.data);
    this.formData=this.data?.payment_system_pay_n_play_form?.fields;
    this.apiUrl=this.data?.payment_system_pay_n_play_form?.url;
    this.initForm();
  }

  initForm() {
    this.form = this.buildForm();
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
  close() {
    this.activeModal.close();
  }

  get formControls() { return this.form.controls; }

  onSubmit() {
    let data={payment_system_pay_n_play_form:this.form.value};
    data['payment_system_pay_n_play_form']['amount']=parseInt(data['payment_system_pay_n_play_form']['amount'])
    this.httpService.postData(this.apiUrl,data).subscribe((res)=>{
      if(res){
        console.log(res);
        this.handlePayments(res);
      }
    })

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

  handleNotify(){

  }

  handleRedirect(response) {
    window.location.href = response.url;
  }

  handlePageRedirect(response) {
    let formData=new FormData();
    formData.append("params",response.options.data.params);
    this.httpService.post(response.options.url,formData).subscribe(paymentDetails=>{
    console.log(paymentDetails);
    });
  }

}
