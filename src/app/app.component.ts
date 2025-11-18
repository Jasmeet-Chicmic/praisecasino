import { Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { Component, OnInit, ViewEncapsulation, EventEmitter } from '@angular/core';
import { NgcNoCookieLawEvent, NgcStatusChangeEvent, NgcInitializeEvent, NgcCookieConsentService, NgcCookieConsentConfig } from 'ngx-cookieconsent';
import { PushNotificationService } from './core/services/push-notification.service'
import { AuthService, RealTimeService, SharedService, HttpService } from './core/services';
import { PaymentsService } from './core/services/payments.service';
import { TournamentsService } from './core/services/tournaments.service';
import { BonusFreespinsService } from './core/services/bonus-freespins.service';
import { GamesService } from './components/home/games/games.service';
import { CookieService } from 'ngx-cookie-service';
import { APIS, USER_DETAILS } from './common/constants';
import { TranslateService } from '@ngx-translate/core';
import { BnNgIdleService } from 'bn-ng-idle';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {

  title = 'Welcome to Praise Casino';
  isLoggedIn;
  sessionDate;
  isHidden;
  private popupOpenSubscription: Subscription;
  private popupCloseSubscription: Subscription;
  private initializeSubscription: Subscription;
  private statusChangeSubscription: Subscription;
  private revokeChoiceSubscription: Subscription;
  private noCookieLawSubscription: Subscription;
  private notificationsSubscription: Subscription;


  constructor(private cookieService: CookieService, private translate: TranslateService, private gameService: GamesService, private httpService: HttpService, private ccService: NgcCookieConsentService, private sharedService: SharedService, private realTimeService: RealTimeService, private paymentService: PaymentsService, private tournamentService: TournamentsService, private bonusService: BonusFreespinsService, private authService: AuthService, private config: NgcCookieConsentConfig, private pushNotificationService: PushNotificationService, private router: Router, private bnIdle: BnNgIdleService) {
  }

  ngOnInit() {

    console.log("this.bnIdle: ", this.bnIdle)
    this.bnIdle.startWatching(1800).subscribe((isTimedOut: boolean) => {
      console.log("isTimedOut: ", isTimedOut);
      if (isTimedOut && this.isLoggedIn) {
        console.log('session expired');
        // alert('session expired')
        this.authService.logout();
      }
    });

    this.authService.setUserData(USER_DETAILS.Locale, this.translate.currentLang);
    this.sharedService.isSupportHidden.subscribe((res) => {
      this.isHidden = res;
    })
    this.sharedService.setSnippetsData();
    this.notificationsSubscription = this.authService.authentication.subscribe((res) => {
      this.isLoggedIn = res;
      console.log("this.isLoggedIn: ", this.isLoggedIn)
      // Fetch data on user login
      if (res) {
        this.realTimeService.get_config();
        this.sharedService.initSubscriptions();
        this.tournamentService.initSubscriptions();
        this.paymentService.initSubscriptions();
        this.bonusService.initSubscriptions();
        this.gameService.initSubscriptions();
        if (!this.authService.getUserData(USER_DETAILS.Currency)) {
          this.httpService.getData(APIS.PLAYER.DATA).subscribe(resp => {
            this.authService.saveUserData(resp.body);
          });
        }

      } else {
        this.sharedService.getCurrentIP();
        this.cookieService.deleteAll('/');
        sessionStorage.clear();
      }
    });
    // this.sharedService.session.subscribe((res)=>{
    //   if(res) {
    //   this.sessionDate=new Date(res.created_at);
    //   }
    // })
    // Initialize push notifications
    this.pushNotificationService.init();

    this.router.events.subscribe(res => {
      if (res instanceof NavigationEnd) {
        window.scrollTo(0, 0 - 100000)

      }
    })

    // subscribe to cookieconsent observables to react to main events
    this.popupOpenSubscription = this.ccService.popupOpen$.subscribe(
      () => {
        // you can use this.ccService.getConfig() to do stuff...
      });

    this.popupCloseSubscription = this.ccService.popupClose$.subscribe(
      () => {
        // you can use this.ccService.getConfig() to do stuff...
      });

    this.initializeSubscription = this.ccService.initialize$.subscribe(
      (event: NgcInitializeEvent) => {
        // you can use this.ccService.getConfig() to do stuff...
      });

    this.statusChangeSubscription = this.ccService.statusChange$.subscribe(
      (event: NgcStatusChangeEvent) => {
        localStorage.setItem('acceptCookie', 'true')
        this.ccService.fadeOut();
        this.config.autoOpen = false;
        // you can use this.ccService.getConfig() to do stuff...
      });

    this.revokeChoiceSubscription = this.ccService.revokeChoice$.subscribe(
      () => {
        // you can use this.ccService.getConfig() to do stuff...
      });

    this.noCookieLawSubscription = this.ccService.noCookieLaw$.subscribe(
      (event: NgcNoCookieLawEvent) => {
        // you can use this.ccService.getConfig() to do stuff...
      });
  }


  ngOnDestroy() {
    // unsubscribe to cookieconsent observables to prevent memory leaks
    this.popupOpenSubscription.unsubscribe();
    this.popupCloseSubscription.unsubscribe();
    this.initializeSubscription.unsubscribe();
    this.statusChangeSubscription.unsubscribe();
    this.revokeChoiceSubscription.unsubscribe();
    this.noCookieLawSubscription.unsubscribe();
  }
}
