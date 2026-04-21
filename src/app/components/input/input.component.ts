import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { Action, Criterion, DecisionMatrix } from '../../services/electre.service';

@Component({
    selector: 'app-input',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        MatButtonModule,
        MatInputModule,
        MatFormFieldModule,
        MatSelectModule,
        MatCardModule,
        MatTableModule
    ],
    templateUrl: './input.component.html',
    styleUrls: ['./input.component.css']
})
export class InputComponent implements OnInit {
    @Output() dataSubmitted = new EventEmitter<{
        actions: Action[];
        criteria: Criterion[];
        decisionMatrix: DecisionMatrix;
        concordanceThreshold: number;
        discordanceThreshold: number;
    }>();

    // Data storage
    actions: Action[] = [];
    criteria: Criterion[] = [];
    decisionMatrix: DecisionMatrix = {};
    concordanceThreshold = 0.75;
    discordanceThreshold = 0.25;

    // Input fields
    newActionName = '';
    newCriterionName = '';
    newCriterionDirection: 'maximize' | 'minimize' = 'maximize';

    private actionCounter = 0;
    private criterionCounter = 0;

    // UI helpers
    displayedColumns: string[] = [];
    actionsForDisplay: Action[] = [];

    ngOnInit() {
        this.loadExampleData();
    }

    // ===== ACTIONS =====
    addAction() {
        if (!this.newActionName.trim()) return;
        const id = `a${++this.actionCounter}`;
        this.actions.push({ id, name: this.newActionName });
        this.decisionMatrix[id] = {};
        this.newActionName = '';
        this.updateDisplayColumns();
    }

    removeAction(index: number) {
        const action = this.actions[index];
        delete this.decisionMatrix[action.id];
        this.actions.splice(index, 1);
        this.updateDisplayColumns();
    }

    // ===== CRITERIA =====
    addCriterion() {
        if (!this.newCriterionName.trim()) return;
        const id = `c${++this.criterionCounter}`;
        const weight = this.criteria.length === 0 ? 1 : 0;
        const newCriterion: Criterion = {
            id,
            name: this.newCriterionName,
            direction: this.newCriterionDirection,
            weight
        };
        this.criteria = [...this.criteria, newCriterion];
        this.newCriterionName = '';
        this.normalizeWeights();
        this.updateDisplayColumns();
    }

    removeCriterion(index: number) {
        const criterion = this.criteria[index];
        this.criteria = this.criteria.filter((_, i) => i !== index);
        this.actions.forEach(action => {
            if (this.decisionMatrix[action.id]) {
                delete this.decisionMatrix[action.id][criterion.id];
            }
        });
        this.normalizeWeights();
        this.updateDisplayColumns();
    }

    updateCriterionWeight(index: number, newWeight: number) {
        this.criteria = this.criteria.map((criterion, i) =>
            i === index ? { ...criterion, weight: newWeight } : criterion
        );
        this.normalizeWeights();
    }

    normalizeWeights() {
        const sum = this.criteria.reduce((s, c) => s + c.weight, 0);
        if (sum > 0) {
            this.criteria = this.criteria.map(c => ({ ...c, weight: c.weight / sum }));
        }
    }

    // ===== DECISION MATRIX =====
    updateMatrixValue(actionId: string, criterionId: string, value: string) {
        if (!this.decisionMatrix[actionId]) {
            this.decisionMatrix[actionId] = {};
        }
        this.decisionMatrix[actionId][criterionId] = parseFloat(value) || 0;
    }

    getMatrixValue(actionId: string, criterionId: string): number {
        return this.decisionMatrix[actionId]?.[criterionId] || 0;
    }

    // ===== COMPUTED PROPERTIES =====
    getWeightSum(): number {
        return this.criteria.reduce((s, c) => s + c.weight, 0);
    }

    isWeightValid(): boolean {
        return Math.abs(this.getWeightSum() - 1.0) < 0.0001;
    }

    // ===== UI UPDATES =====
    updateDisplayColumns() {
        this.displayedColumns = ['criterion', ...this.actions.map(a => a.id)];
        this.actionsForDisplay = [...this.actions];
    }

    // ===== VALIDATION & SUBMISSION =====
    isDataValid(): boolean {
        if (this.actions.length === 0) return false;
        if (this.criteria.length === 0) return false;

        const weightSum = this.getWeightSum();
        return true;
    }

    submitData() {
        if (!this.isDataValid()) {
            alert('Please fill in all data correctly');
            return;
        }

        this.dataSubmitted.emit({
            actions: this.actions,
            criteria: this.criteria,
            decisionMatrix: this.decisionMatrix,
            concordanceThreshold: this.concordanceThreshold,
            discordanceThreshold: this.discordanceThreshold
        });
    }

    // ===== EXAMPLE DATA =====
    loadExampleData() {
        // Example: Choosing a car
        this.actions = [
            { id: 'a1', name: 'Honda Civic' },
            { id: 'a2', name: 'Toyota Corolla' },
            { id: 'a3', name: 'Ford Focus' },
            { id: 'a4', name: 'BMW 3 Series' }
        ];

        this.criteria = [
            { id: 'c1', name: 'Price', direction: 'minimize', weight: 0.3 },
            { id: 'c2', name: 'Fuel Efficiency', direction: 'maximize', weight: 0.25 },
            { id: 'c3', name: 'Performance', direction: 'maximize', weight: 0.25 },
            { id: 'c4', name: 'Comfort', direction: 'maximize', weight: 0.2 }
        ];

        this.decisionMatrix = {
            'a1': { 'c1': 25000, 'c2': 8.5, 'c3': 7, 'c4': 7 },
            'a2': { 'c1': 22000, 'c2': 8.8, 'c3': 6.5, 'c4': 7.5 },
            'a3': { 'c1': 23000, 'c2': 8.2, 'c3': 7.5, 'c4': 6.5 },
            'a4': { 'c1': 45000, 'c2': 7, 'c3': 9, 'c4': 9 }
        };
        this.actionCounter = this.actions.length;
        this.criterionCounter = this.criteria.length;
        this.updateDisplayColumns();
    }

    clearData() {
        this.actions = [];
        this.criteria = [];
        this.decisionMatrix = {};
        this.actionCounter = 0;
        this.criterionCounter = 0;
        this.updateDisplayColumns();
    }
}
