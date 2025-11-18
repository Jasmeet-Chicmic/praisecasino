import { Component, OnInit, OnDestroy } from '@angular/core';
import { HttpService, AuthService } from 'src/app/core/services';
import { APIS } from 'src/app/common/constants';
import { Router } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

@Component({
    selector: 'static-info-pages',
    templateUrl: './static-info-pages.component.html',
    styleUrls: ['./static-info-pages.component.scss']
})
export class StaticInfoPagesComponent implements OnInit,OnDestroy {
    data:any;
    pagePath;
    constructor(
        private translate: TranslateService,
        private titleService: Title,
        private metaService: Meta,
        private httpService : HttpService,
        private authService: AuthService
    ) { }
        
    ngOnInit(): void {
        this.pagePath = APIS.CMS.PAGES + this.authService.getPath();
        this.getData();
        this.translate.onLangChange.subscribe((res)=>{
            this.getData();
        })
    }

    getData(){
        this.httpService.getData(this.pagePath).subscribe((resp) =>{
            this.data = resp.body;
            if(this.data.blocks){
                this.titleService.setTitle(this.data.blocks.title || "");
                this.metaService.addTags([
                    { name: 'keywords', content: this.data.blocks.keywords || "" },
                    { name: 'description', content: this.data.blocks.description || "" }
                ]);
            }
        });
    }

    ngOnDestroy(){
        this.titleService.setTitle("Praise Casino");
    }
}