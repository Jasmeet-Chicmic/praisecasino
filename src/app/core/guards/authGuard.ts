
import { AuthService, ModalService, SharedService } from 'src/app/core/services';
import { Injectable, ChangeDetectorRef } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  ActivatedRoute,
  Params
} from '@angular/router';
import { Observable } from 'rxjs';
import { TranslateService, LangChangeEvent } from '@ngx-translate/core';
import { LoginComponent } from 'src/app/modules/auth/login/login.component';
import { DEFAULT_VALUES } from 'src/app/common/constants';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard {

  constructor(
    private authService: AuthService,
    private router: Router,
    private modalService:ModalService,
    private sharedService:SharedService
  ) { }

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    if (this.authService.isAuthenticated()) {
      return true;
    }
    this.router.navigateByUrl('/');
    this.modalService.openModal(LoginComponent);
    return false;
  }

}

@Injectable({
  providedIn: 'root'
})
export class LangGuard {
  currentLang;
  btag;
  constructor(
    private router: Router,
    private translateService: TranslateService,
    private activatedRoute:ActivatedRoute,
    private authService:AuthService
  ) { }

  canActivate( next: ActivatedRouteSnapshot, state: RouterStateSnapshot ): Observable<boolean> | Promise<boolean> | boolean {
    this.currentLang = this.translateService.currentLang || DEFAULT_VALUES.LOCALE;
    if (next.queryParams.btag) {
      // this.authService.setUserData('btag', next.queryParams.btag)
      this.authService.getAffiliatesTag('btag',next.queryParams.btag)
    }
    if (next.queryParams.ctag) {
      // this.authService.setUserData('ctag', next.queryParams.ctag)
      this.authService.getAffiliatesTag('ctag',next.queryParams.ctag)
    }
    if(next.params.lang){
      if(next.params.lang != this.currentLang && !parseInt(next.params.lang))
        this.router.navigateByUrl(`/${this.currentLang}${state.url}`);
    }
    else if(state.url != "/"){
      if(state.url.split('/').map((e,i)=> e == this.currentLang ? i : 0).filter(Boolean).toString().includes("1,2,3")){
        /** -- if url is not exist */
        this.router.navigateByUrl(`/${this.currentLang}`);
      }
      else{
        this.router.navigateByUrl(`/${this.currentLang}${state.url}`);
      }
    }
    else{
      this.router.navigateByUrl(`/${this.currentLang}`);
    }
    return true;
  }
}