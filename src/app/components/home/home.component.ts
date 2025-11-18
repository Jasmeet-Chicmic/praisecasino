import { GamesService } from './games/games.service';
import { IWinner, WINNER_TYPE } from './../../core/interfaces/winner';
import { DEFAULT_VALUES, GAMES_LIST, MODALS } from './../../common/constants';
import { IGameProvider, ICollection } from './../../core/interfaces/games';
import { AuthService, RealTimeService, SharedService, ModalService } from 'src/app/core/services';
import { Component, HostListener, OnInit, ViewEncapsulation } from '@angular/core';
import { HomeService } from 'src/app/core/services/home.service';
import { Subscription } from 'rxjs';
import { RegisterComponent } from 'src/app/modules/auth/register/register.component';
import { Title } from '@angular/platform-browser';
import { PayNPlayResolver } from 'src/app/core/services/pay-n-play.resolver';
import { DepositsComponent } from 'src/app/modules/users/payments/deposits/deposits.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { PayNPlayModalComponent } from 'src/app/modules/shared/pay-n-play-modal/pay-n-play-modal.component';
import { TranslateService } from '@ngx-translate/core';


@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  encapsulation:ViewEncapsulation.None
})
export class HomeComponent implements OnInit {
  slides = [
    { img: "assets/img/games/legend_big.jpg", btnText: 'WELCOME OFFER' },
    { img: "assets/img/games/vicky_big.jpg", btnText: 'Get Free Spins' },
    { img: "assets/img/games/legend_big.jpg", btnText: 'WELCOME OFFER' },
  ];
  winners: IWinner[];
  winnerType: WINNER_TYPE;
  providers: IGameProvider[];
  allGames: any;
  gameCollection: ICollection[];
  slideConfig = { "slidesToShow": 2, "slidesToScroll": 1 };
  isLoginUser: boolean;
  subscriptions: Array<Subscription> = [];
  welcomeContent: string = "";
  GAME_LIST = { ...GAMES_LIST };
  content;
  faqCardsData;
  isPNPAllowed=false;
  // depositButton=this.translate.instant('links_text.deposit');
  mobile: boolean = false;
  @HostListener('window:resize', ['$event'])
  onResize(event) {
    this.mobile = (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE_SMALL) ? true : false;
  }

  constructor(
    private authService: AuthService,
    private realTimeService: RealTimeService,
    private gameService: GamesService,
    private modalService:ModalService,
    public homeService: HomeService,
    private sharedService: SharedService,
    private titleService:Title,
    private pnpService:PayNPlayResolver,
    private ngModal: NgbModal,
    // private translate:TranslateService
  ) { }

  ngOnInit(): void {
    this.mobile = (window.innerWidth <= DEFAULT_VALUES.MOBILE_SIZE_SMALL) ? true : false;
    this.getData();
    this.initSubscriptions();
    this.homeService.getLatestWinners();
    this.subscribeRealTimeData();
  }


  initSubscriptions() {
    this.sharedService.currentIP.subscribe((res)=>{
      if(res) {
        this.isPNPAllowed=this.pnpService.isCountryAllowed(res.country_code)?true:false;
        // if(this.isPNPAllowed && this.translate.currentLang=='fi'){
        //   this.depositButton=this.translate.instant('text.deposit_and_play');
        // }
      } else {
        this.sharedService.getCurrentIP();
      }
    })

    this.titleService.setTitle("Praise casino");

    this.authService.authentication.subscribe((res: boolean) => {
      this.isLoginUser = !!res;
    });

    this.gameService.updateList.subscribe(res => {
      if (res) {
        this.providers = this.gameService.providers;
        this.allGames = this.gameService.allGames;
      }
    });

    this.subscriptions[0] = this.sharedService.snippets.subscribe(res => {
      this.welcomeContent = res.find(snippet => snippet.id == "home-welcome")?.content || "";
      this.faqCardsData = JSON.parse(res.find(snippet => snippet.id == "faq-cards-data")?.content) || {};
    });
  }

  onSignUp(value?) {
    if(this.isPNPAllowed) {
      let modalRef=this.ngModal.open(PayNPlayModalComponent, {
        size: 'md',
        keyboard: false,
        windowClass: 'pnp-modal',
        centered: true
      });
      modalRef.componentInstance.type=MODALS.SIGNUP;
    } else {
    this.modalService.openModal(RegisterComponent);
    }
  }

  openDeposits() {
    this.ngModal.open(DepositsComponent, {
      size: 'lg',
      keyboard: false,
      windowClass: 'modal-active'
    });
  }
  
  subscribeRealTimeData() {
    this.realTimeService.subscribe('public:wins', function (resp) {
      console.log("Real time channel public:wins", resp);
      var gameData = resp.data;
      if (gameData.round.bet < gameData.round.win) {
        gameData.nickname = gameData.player.nickname;
        gameData.win_amount_cents = gameData.round.win;
        gameData.currency = gameData.round.currency;
        gameData.humanized_win = gameData.round.win;
        this.winners.unshift(gameData);
      }
    });
  }

  getData() {
    this.sharedService.snippets.subscribe(res=>{
      if(res) {
      let data=JSON.parse(res.find(snippet => snippet.id == "home-banner")?.content);
      this.content=data;
    }
    });
  }

  ngOnDestroy() {
    this.subscriptions.forEach(sub =>{
        sub.unsubscribe();
    });
  }
}
