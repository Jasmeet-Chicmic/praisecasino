import { Component, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { SharedService } from 'src/app/core/services';

@Component({
  selector: 'app-pay-n-play-modal',
  templateUrl: './pay-n-play-modal.component.html',
  styleUrls: ['./pay-n-play-modal.component.scss']
})
export class PayNPlayModalComponent implements OnInit {

  content;
  type;
  constructor(
    private sharedService:SharedService,
    private activeModal: NgbActiveModal,
  ) { }

  ngOnInit(): void {
    this.getData();
  }

  getData() {
    this.sharedService.snippets.subscribe(res=>{
      if(res) {
      let data=JSON.parse(res.find(snippet => snippet.id == "home-banner")?.content);
      this.content=data;
    }
    });
  }

  close(event) {
    this.activeModal.close();
  }

}
