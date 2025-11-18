import { Component, OnInit } from '@angular/core';
import { HttpService } from 'src/app/core/services/http.service';
import { APIS } from 'src/app/common/constants';
@Component({
  selector: 'app-auth-providers',
  templateUrl: './auth-providers.component.html',
  styleUrls: ['./auth-providers.component.scss']
})
export class AuthProvidersComponent implements OnInit {

  allAuthProviders = [];
  constructor(
    private httpService: HttpService
  ) {

  }

  ngOnInit(): void {
    this.httpService.getData(APIS.ALL_AUTH_PROVIDERS_LIST).subscribe((res) => {
      console.log(res);
      this.allAuthProviders = res.body;
    });
  //   this.httpService.postData(APIS.SIGN_IN, {
  //     "user": {
  //         "email": "user123@yopmail.com",
  //         "password": "user@123"
  //     }
  // }).subscribe((res)=>{ console.log(res)});
  }

  getPath(path) {
    return `https://s5.casino.softswiss.com${path}`;
  }
}
