import { Component, OnInit } from '@angular/core';
import { SharedService } from 'src/app/core/services';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent implements OnInit {
  subscriptions: Array<Subscription> = [];
  footerContent: string = "";
  constructor(private sharedService: SharedService) { }

  ngOnInit(): void {
    this.subscriptions[0] = this.sharedService.snippets.subscribe(res=>{
      this.footerContent = res.find(snippet => snippet.id == "footer-content")?.content || "";
    });
  }
  ngOnDestroy() {
    this.subscriptions.forEach(sub =>{
        sub.unsubscribe();
    });
  }
}