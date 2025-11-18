import { Component, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { APIS } from 'src/app/common/constants';
import { AuthService, HttpService } from 'src/app/core/services';
import * as _ from 'lodash';

@Component({
  selector: 'app-reality-check',
  templateUrl: './reality-check.component.html',
  styleUrls: ['./reality-check.component.scss']
})
export class RealityCheckComponent implements OnInit {

  realityCheckData;
  constructor(private activeModal: NgbActiveModal, private httpService: HttpService, private authService: AuthService) { }

  ngOnInit(): void {
    this.httpService.getData(APIS.PLAYER.REALITY_CHECK).subscribe((res) => {
      this.realityCheckData = this.prepareData(res.body);

      //   {
      //     "activity_sum": {
      //       "NOK":"700.0"
      //     },
      //   "wager_sum": {
      //     "NOK":"-1100.0"
      //   },
      //   "period":{
      //     "from":"2020-11-27T12:47:49.000Z",
      //     "to":"2020-11-27T13:18:19.659Z"
      //   }
      // }

      // {
      //   "activity_sum": {
      //     "USD": -100.0
      //   },
      //   "wager_sum": {
      //     "USD": -300.0
      //   },
      //   "period": {
      //     "from": "2020-11-02T08:10:09.027Z",
      //     "to": "2020-11-02T12:16:09.027Z"
      //   }
      // }
    })
  }

  prepareData(activity_data) {
    if (activity_data) {
      let data = {
        win: {},
        lost: {},
        wager_sum: activity_data.wager_sum,
        period: activity_data.period
      };

      data.period.time = ((new Date(activity_data.period.to)).getTime() - (new Date(activity_data.period.from)).getTime() / 60000).toFixed(0);
      console.log("data.period.time: ", data.period.time)
      _.map(activity_data.activity_sum, function (value, key) {
        if (value <= 0) {
          data.lost[key] = value * -1;
        }

        if (value >= 0) {
          data.win[key] = value;
        }
      });
      // data=_.pickBy(data, val => ![null, undefined, '',{},_.isEmpty()].includes(val));
      return data;
    }
    return;
  }

  logout() {
    this.authService.logout();
    this.close();
  }

  close() {
    this.activeModal.close();
  }

}
