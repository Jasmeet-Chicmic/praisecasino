import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalService } from 'src/app/core/services';
import { PayNPlayModalComponent } from '../pay-n-play-modal/pay-n-play-modal.component';
import { PayNPlayResolver } from 'src/app/core/services/pay-n-play.resolver';

@Component({
  selector: 'app-pay-n-play',
  templateUrl: './pay-n-play.component.html',
  styleUrls: ['./pay-n-play.component.scss']
})
export class PayNPlayComponent implements OnInit {

  title;
  formData;
  url;
  currentCountry;
  constructor(
    private activatedRoute:ActivatedRoute,
    private router:Router,
    private modalService:ModalService,
    private pnpservice:PayNPlayResolver
    ) { }

  ngOnInit(): void {
    this.url=this.router.url;
    this.activatedRoute.data.subscribe((res)=>{
      if(this.pnpservice.isCountryAllowed(res?.data[2]?.body?.country_code)){
      if(this.url.includes('signin')){
        this.title="Sign In"
      this.formData=res.data[0].body.sign_in;
      } else if(this.url.includes('signup')) {
        this.title="Sign Up"
        this.formData=res.data[0].body.sign_up;
      }
      // console.log(this.formData);
      this.router.navigate(['/']);
      this.modalService.openModal(PayNPlayModalComponent,{title:this.title,data:this.formData})
    } else {
      this.router.navigate(['/']);
    }
    })
    
  }
}
