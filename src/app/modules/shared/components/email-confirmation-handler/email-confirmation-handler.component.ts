import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpService } from 'src/app/core/services/http.service';
import { APIS } from 'src/app/common/constants';
import { AlertService, ModalService } from 'src/app/core/services';
import { MyProfileComponent } from 'src/app/modules/users/my-profile/my-profile.component';

@Component({
  selector: 'app-email-confirmation-handler',
  templateUrl: './email-confirmation-handler.component.html',
  styleUrls: ['./email-confirmation-handler.component.scss']
})
export class EmailConfirmationHandlerComponent implements OnInit {

  token;
  constructor(
    private route: ActivatedRoute,
    private httpService: HttpService,
    private router: Router,
    private alertService: AlertService,
    private modalService:ModalService
  ) { }

  ngOnInit(): void {
    // Get query params from current route
    this.route.queryParamMap.subscribe((queryParams: any) => {
      this.token = queryParams?.params;
      this.confirmToken(this.token);
    });
  }

  /**
   * Send token to backend for confirmation
   * @param token 
   */
  confirmToken(token) {
    this.httpService.getData(APIS.EMAIL_CONFORMATION, this.token).subscribe((res) => {
      this.alertService.success('Your account has been confirmed succesfully');
      this.router.navigate(['/']);
      this.modalService.openModal(MyProfileComponent, { goToLimits: true });
    }, err => {
      this.alertService.error('Conformation link has been expired');
      this.router.navigate(['/']);
    });
  }
}
