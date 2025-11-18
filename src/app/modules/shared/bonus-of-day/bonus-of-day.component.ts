import { Component, OnInit, HostListener, ViewChild, Input } from '@angular/core';
import { DEFAULT_VALUES, APIS, PROMOTION_BONUSES_TYPE, WEEKDAYS, MODALS } from 'src/app/common/constants';
import { SlickCarouselComponent } from 'ngx-slick-carousel';
import { SharedService, AuthService, ModalService, HttpService } from 'src/app/core/services';
import { DepositsComponent } from 'src/app/modules/users/payments/deposits/deposits.component';
import { LoginComponent } from 'src/app/modules/auth/login/login.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateService } from '@ngx-translate/core';
import { PayNPlayModalComponent } from '../pay-n-play-modal/pay-n-play-modal.component';

@Component({
  selector: 'app-bonus-of-day',
  templateUrl: './bonus-of-day.component.html',
  styleUrls: ["./bonus-of-day.component.scss","../../../components/promotions/promotions.component.scss"]
})
export class BonusOfDayComponent implements OnInit {
  @Input() page;
  title;
  // slides = [
  //   { img: "assets/img/games/legend_big.jpg", btnText: 'WELCOME OFFER' },
  //   { img: "assets/img/games/vicky_big.jpg", btnText: 'Get Free Spins' },
  //   { img: "assets/img/games/legend_big.jpg", btnText: 'WELCOME OFFER' },
  // ];
  slides:any=[];
  filteredSlides=[];
  bonusTypes=PROMOTION_BONUSES_TYPE;
  depositsCount=0;
  slideConfig = { "slidesToShow": 2, "slidesToScroll": 1 };
  activeBonusType=PROMOTION_BONUSES_TYPE.STANDARD;
  displayBonusType;
  isPNPAllowed: boolean;
  @ViewChild('slickModal') slickModal: SlickCarouselComponent;
  @HostListener('window:resize', ['$event'])
  onResize(event) {
    if(this.page=='Bonus of Day'){
    this.slideConfig.slidesToShow = (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE) ? 1 : 2;
    this.slickModal.unslick();
    this.slickModal.initSlick();
    // this.slickModal.slickGoTo(0);
    }
  }
  constructor(private sharedService:SharedService,private translate:TranslateService,private httpService:HttpService,private ngModal:NgbModal,private authService:AuthService, private modalService:ModalService) {}

  getData() {
    this.sharedService.snippets.subscribe(res=>{
      if(res.length>0) {
      let data=JSON.parse(res.find(snippet => snippet.id == "bonus-of-day")?.content)
      if(this.slides.length==0) {
      this.slides=data.offers || [];
      this.slides=this.slides.map(offer => {
        return offer?.highroller && offer.standard ? {...offer, activeType: this.bonusTypes.STANDARD} : offer
      });
      }
      this.title=data.title;
      this.getAPIData();
    }
    });
    this.sharedService.pnpAlowed.subscribe(res=>{
      this.isPNPAllowed=res;
    });
  }

  getAPIData() {
    this.httpService.getData(APIS.PLAYER.STATS).subscribe((res)=>{
      if(res.body){
      this.depositsCount=res?.body?.deposits_count || 0;
      }
      this.filterOffers(this.slides);
    })
  }

  changeType(event,offer) {
    if(event.target.checked){
      offer.activeType=this.bonusTypes.HIGHROLLER;
    } else {
      offer.activeType=this.bonusTypes.STANDARD;
    }
  }

  changeBonusType(event) {
    if(event.target.checked){
      this.activeBonusType=this.bonusTypes.HIGHROLLER;
    } else {
      this.activeBonusType=this.bonusTypes.STANDARD;
    }
    this.displayBonusType=this.translate.instant(`title.${this.activeBonusType}`);
  }

  filterOffers(promotions) {
    this.filteredSlides=[];
    let d = new Date();
    promotions.forEach((offer) => {
      if (typeof (offer.deposit) == PROMOTION_BONUSES_TYPE.NUMBER) {
        if( offer.deposit == this.depositsCount + 1){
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
  }

  ngOnInit(): void {
    this.displayBonusType=this.translate.instant(`title.${this.activeBonusType}`);
    if(!this.page) {
      this.page='Bonus of Day';
    }
    if (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE) {
      this.slideConfig.slidesToShow = 1;
    }
    this.getData();
  }

  onClick(event) {
    if(this.authService.isAuthenticated()) {
      this.ngModal.open(DepositsComponent, {
        size: 'lg',
        keyboard: false,
        windowClass: 'modal-active'
      });
    } else {
      if(this.isPNPAllowed) {
        let modalRef=this.ngModal.open(PayNPlayModalComponent, {
          size: 'md',
          keyboard: false,
          windowClass: 'pnp-modal',
          centered: true
        });
        modalRef.componentInstance.type=MODALS.LOGIN;
      } else {
      this.modalService.openModal(LoginComponent);
      }
    }
  }

}
