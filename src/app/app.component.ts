import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { InputComponent } from './components/input/input.component';
import { CalculationsComponent } from './components/calculations/calculations.component';
import { GraphComponent } from './components/graph/graph.component';
import { ELECTREService, Action, Criterion, DecisionMatrix, ELECTREResult } from './services/electre.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, InputComponent, CalculationsComponent, GraphComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  result: ELECTREResult | null = null;
  actions: Action[] = [];
  criteria: Criterion[] = [];
  concordanceThreshold: number = 0.75;
  discordanceThreshold: number = 0.25;
  showResults = false;
  errorMessage = '';

  constructor(private electreService: ELECTREService) { }

  ngOnInit() { }

  onDataSubmitted(data: {
    actions: Action[];
    criteria: Criterion[];
    decisionMatrix: DecisionMatrix;
    concordanceThreshold: number;
    discordanceThreshold: number;
  }) {
    try {
      this.errorMessage = '';
      this.actions = data.actions;
      this.criteria = data.criteria;
      this.concordanceThreshold = data.concordanceThreshold;
      this.discordanceThreshold = data.discordanceThreshold;

      // Run calculation
      this.result = this.electreService.calculate(
        data.actions,
        data.criteria,
        data.decisionMatrix,
        data.concordanceThreshold,
        data.discordanceThreshold
      );

      this.showResults = true;
    } catch (error: any) {
      this.errorMessage = error.message || 'An error occurred during calculation';
      this.showResults = false;
    }
  }

  resetResults() {
    this.result = null;
    this.showResults = false;
    this.errorMessage = '';
  }
}
