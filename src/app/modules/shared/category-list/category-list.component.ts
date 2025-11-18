import { CATEGORY_TABS } from '../../../core/interfaces/games';
import { Component, OnInit, Output, EventEmitter, Input, AfterViewInit, ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'app-category-list',
  templateUrl: './category-list.component.html',
  styleUrls: ['./category-list.component.scss'],
  encapsulation:ViewEncapsulation.None  
})
export class CategoryListComponent implements OnInit, AfterViewInit {
  @Input() initCategory;
  @Input() categories;
  @Output() onSelectCategory = new EventEmitter();
  @Input() isGamePlay;
  @Output() showTabs= new EventEmitter();
  showGames=false;

  // categories = [...CATEGORY_TABS]
  constructor() { }

  ngOnInit(): void {

  }
  ngAfterViewInit(): void {
    this.onClickCategory(this.initCategory)
  }

  onClickCategory(category) {
    document.getElementById(category.id).classList.add('active');
    this.categories.forEach(obj => {
      if (obj.id != category.id) {
        document.getElementById(obj.id).classList.remove('active');
      }
    })
    this.onSelectCategory.emit(category)
  }

  onShowDiv() {
    this.showGames=!this.showGames;
    this.showTabs.emit(this.showGames);
  }

}
