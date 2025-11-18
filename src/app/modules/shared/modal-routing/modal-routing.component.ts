import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { LoginComponent } from '../../auth/login/login.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ROUTING } from 'src/app/common/constants';
import { RegisterComponent } from '../../auth/register/register.component';
import { ForgotPasswordComponent } from '../../auth/forgot-password/forgot-password.component';
import { MyProfileComponent } from '../../users/my-profile/my-profile.component';

@Component({
    selector: 'modal-routing',
    template: '',
    styles: ['']
})
export class ModalRoutingComponent implements OnInit {
    
    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private ngModal: NgbModal
    ) { }
    
    ngOnInit(): void {
        // console.log(this.route.routeConfig.path, this.router.url);
        let url = this.router.url;
        let component:any;
        let data: any = {};
        if(url.includes(ROUTING.USER.LOGIN)){
            component = LoginComponent;
        }
        else if(url.includes(ROUTING.USER.SIGNUP)){
            component = RegisterComponent;
        }
        else if(url.includes(ROUTING.USER.FORGOT_PASSWORD)){
            component = ForgotPasswordComponent;
        }
        else if(url.includes(ROUTING.USER.PROFILE) || url.includes(ROUTING.USER.PROFILE_EDIT)){
            component = MyProfileComponent;
            data.profileEdit = url.includes(ROUTING.USER.PROFILE_EDIT);
        }
        let modal = this.ngModal.open(component, {
            size: 'lg',
            centered: true,
            backdrop: 'static',
            keyboard: false,
        });
        if(Object.keys(data).length){
            Object.keys(data).forEach(key =>{
                modal.componentInstance[key] = data[key];
            });
        }
        this.router.navigate(['/']);
    }   
}