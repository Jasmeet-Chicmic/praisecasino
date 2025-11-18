import { Router } from '@angular/router';
import { IWinner, WINNER_TYPE } from './../../../core/interfaces/winner';
import { Component, OnInit, Input } from '@angular/core';

@Component({
  selector: 'app-winner',
  templateUrl: './winner.component.html',
  styleUrls: ['./winner.component.scss']
})
export class WinnerComponent implements OnInit {
  @Input() winners: IWinner[];
  @Input() winnerType: WINNER_TYPE;
  @Input() smallTitle: boolean;

  constructor(private router: Router) { }

  ngOnInit(): void {
  }

  getName(name: string) {
    return name.split(' ').map(obj => obj[0]).join('.');
  }

  playGame(winner: IWinner) {
    this.router.navigate(['/play-games', winner.game_identifier]);
  }
}
