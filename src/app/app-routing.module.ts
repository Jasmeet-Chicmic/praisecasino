import { GamePlayService } from './core/services/game-play.service';
import { AuthGuard, LangGuard } from 'src/app/core/guards/authGuard';
import { HowItWorkComponent } from './components/how-it-work/how-it-work.component';
import { CasinoComponent } from './components/casino/casino.component';
import { CategoryGamesComponent } from './components/category-games/category-games.component';
import { Category } from './core/interfaces/games';
import { HomeService } from './core/services/home.service';
import { HomeComponent } from './components/home/home.component';
import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { PaymentsComponent } from './modules/users/payments/payments/payments.component';
import { PaymentMethodsComponent } from './modules/users/payments/payment-methods/payment-methods.component';
import { ConfirmLinkComponent } from './modules/shared/confirm-link/confirm-link.component';
import { GamePlayComponent } from './components/game-play/game-play.component';
import { ModalRoutingComponent } from './modules/shared/modal-routing/modal-routing.component';
import { TournamentsComponent } from './components/tournaments/tournaments.component';
import { LoyaltyComponent } from './modules/users/loyalty/loyalty.component';
import { StaticInfoPagesComponent } from './components';
import { PromotionsComponent } from './components/promotions/promotions.component';
import { NotfoundComponent } from './notfound/notfound.component';


const routes: Routes = [
  { path: '', canActivate: [LangGuard], component: HomeComponent, resolve: { data: HomeService } },
  // { path: '?btag=:btag', component: HomeComponent, resolve: { data: HomeService } },
  {
    path: ':lang', canActivate: [LangGuard], children: [
      // { path: '', redirectTo: 'home', pathMatch: 'full' },
      // Static Pages
      { path: '', component: HomeComponent, resolve: { data: HomeService } },
      { path: 'about-us', component: StaticInfoPagesComponent },
      { path: 'responsible-gaming', component: StaticInfoPagesComponent },
      { path: 'game-rules', component: StaticInfoPagesComponent },
      { path: 'privacy-policy', component: StaticInfoPagesComponent },
      { path: 'complaints', component: StaticInfoPagesComponent },
      { path: 'registration-procedure', component: StaticInfoPagesComponent },
      { path: 'terms-and-conditions', component: StaticInfoPagesComponent },
      { path: 'bonus-terms-conditions', component: StaticInfoPagesComponent },
      { path: 'cookie-policy', component: StaticInfoPagesComponent },
      { path: 'payment-methods', component: PaymentMethodsComponent },
      { path: 'promotions', component: PromotionsComponent },
      { path: 'not-found', component: NotfoundComponent },

      // { path: 'auth', loadChildren: () => import('./modules/auth/auth.module').then(m => m.AuthModule) },
      // { path: 'users', loadChildren: () => import('./modules/users/users.module').then(m => m.UsersModule) },
      { path: 'how-it-work', component: HowItWorkComponent, resolve: { data: HomeService } },

      // Games Routes
      { path: 'games', component: CategoryGamesComponent, data: { title: 'page_titles.our_games', category: Category.ALL }, resolve: { data: HomeService } },
      { path: 'play-games/:url', component: GamePlayComponent, canActivate: [AuthGuard], resolve: { data: GamePlayService } },
      { path: 'play-games-for-fun/:url', component: GamePlayComponent, data: { type: 'FUN' }, resolve: { data: GamePlayService } },
      { path: 'new-games', component: CategoryGamesComponent, data: { title: 'page_titles.new_games', category: Category.NEW }, resolve: { data: HomeService } },
      { path: 'popular-games', component: CategoryGamesComponent, data: { title: 'page_titles.popular_games', category: Category.POPULAR }, resolve: { data: HomeService } },
      { path: 'games/providers/:id', component: CasinoComponent, data: { title: "page_titles.casino", category: Category.ALL }, resolve: { data: HomeService } },
      { path: 'casino', component: CasinoComponent, data: { title: "page_titles.casino", category: Category.ALL }, resolve: { data: HomeService } },
      { path: 'live-casino', component: CategoryGamesComponent, data: { title: 'page_titles.live_casino', category: Category.LIVE_CASINO }, resolve: { data: HomeService } },
      { path: 'jackpot', component: CategoryGamesComponent, data: { title: "page_titles.jackpots", category: Category.JACKPOT }, resolve: { data: HomeService } },
      { path: 'megaways', component: CategoryGamesComponent, data: { title: "page_titles.megaways", category: Category.MEGAWAYS }, resolve: { data: HomeService } },
      { path: 'epic-wins', component: CategoryGamesComponent, data: { title: 'page_titles.epic_wins_over*10.000', category: Category.EPIC_WINS }, resolve: { data: HomeService } },
      { path: 'fruit-machines', component: CategoryGamesComponent, data: { title: 'page_titles.classic_fruit_machines', category: Category.CLASSIC_FRUIT_MACHINES }, resolve: { data: HomeService } },
      { path: 'cluster-plays', component: CategoryGamesComponent, data: { title: 'page_titles.cluster_plays', category: Category.CLUSTER_PLAYS }, resolve: { data: HomeService } },
      { path: 'win-both-ways', component: CategoryGamesComponent, data: { title: 'page_titles.win_both_ways', category: Category.WIN_BOTH_WAYS }, resolve: { data: HomeService } },
      { path: 'loyalty-program', component: LoyaltyComponent },

      // Modules
      { path: 'auth', loadChildren: () => import('./modules/auth/auth.module').then(m => m.AuthModule) },
      { path: 'users', loadChildren: () => import('./modules/users/users.module').then(m => m.UsersModule) },
      {
        path: 'payment', children: [
          { path: 'success', component: PaymentsComponent, data: { status: 'success' } },
          { path: 'pending', component: PaymentsComponent, data: { status: 'pending' } },
          { path: 'failure', component: PaymentsComponent, data: { status: 'failure' } }
        ]
      },
      // {
      //   path: 'tournaments', children: [
      //     { path: '', component: TournamentsComponent },
      //     { path: ':id', component: TournamentsComponent, resolve: { data: HomeService }}
      //   ]
      // },
      {
        path: 'profile', children: [
          { path: 'info', component: ModalRoutingComponent },
          { path: 'edit', component: ModalRoutingComponent },
          { path: 'limits/confirm', component: ConfirmLinkComponent },
        ]
      }
    ]
  },
  { path: '**', canActivate: [LangGuard], component: HomeComponent }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
