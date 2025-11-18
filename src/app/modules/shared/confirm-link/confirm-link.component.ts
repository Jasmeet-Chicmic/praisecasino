import { Component, OnInit } from '@angular/core';
import { AlertService, HttpService } from 'src/app/core/services';
import { ActivatedRoute, Router } from '@angular/router';
import { APIS } from 'src/app/common/constants';

@Component({
    selector: 'confirm-link',
    template: ''
})
export class ConfirmLinkComponent implements OnInit {
    token: String;
    constructor(
        private route: ActivatedRoute,
        private httpService: HttpService,
        private alertService:AlertService,
        private router: Router
    ) { }
    
    ngOnInit(): void {
        this.route.queryParams.subscribe(params => {
            this.token = params['token'];
            this.confirm();
        });
    }
    
    confirm(){
        this.httpService.postData(APIS.USER_LIMIT_CONFIRM, { token: this.token }).subscribe( resp =>{
            this.alertService.success("Your limit is confirmed.");
            this.router.navigate(['/']);
        }, err =>{
            this.alertService.error("This token either used or expired.");
            this.router.navigate(['/']);
        });
    }
}