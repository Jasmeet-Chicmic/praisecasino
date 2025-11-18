import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { HttpService } from 'src/app/core/services';
import { APIS } from 'src/app/common/constants';
import { Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-promotions',
  templateUrl: './promotions.component.html',
  styleUrls: ['./promotions.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class PromotionsComponent implements OnInit {

  content; 
  data;
  constructor(private httpService:HttpService,private translate:TranslateService,private router:Router,private metaService: Meta,private titleService: Title) { }

  ngOnInit(): void {
    this.getCMSData();
    this.translate.onLangChange.subscribe((res)=>{
      this.getCMSData();
    })
  }

  goTo(link) {
    this.router.navigate([link]);
  }

  getCMSData() {
    this.httpService.getData(`${APIS.CMS.PAGES}/promotions`).subscribe(res=>{
      this.data=res.body;
      this.content=this.data.content;
      if(this.data.blocks){
        this.titleService.setTitle(this.data.blocks.title || "");
        this.metaService.addTags([
            { name: 'keywords', content: this.data.blocks.keywords || "" },
            { name: 'description', content: this.data.blocks.description || "" }
        ]);
    }
    });
  }

}
