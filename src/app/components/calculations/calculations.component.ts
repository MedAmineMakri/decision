import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { Action, Criterion, ELECTREResult } from '../../services/electre.service';

@Component({
    selector: 'app-calculations',
    standalone: true,
    imports: [CommonModule, MatCardModule, MatTableModule, MatTabsModule],
    templateUrl: './calculations.component.html',
    styleUrls: ['./calculations.component.css']
})
export class CalculationsComponent implements OnInit {
    @Input() result: ELECTREResult | null = null;
    @Input() actions: Action[] = [];
    @Input() criteria: Criterion[] = [];

    displayedColumnsNorm: string[] = [];
    displayedColumnsConcordance: string[] = [];
    displayedColumnsDiscordance: string[] = [];
    displayedColumnsOutranking: string[] = [];

    outrankingTableData: any[] = [];

    ngOnInit() {
        if (this.result && this.actions && this.criteria) {
            this.initializeTableColumns();
        }
    }

    initializeTableColumns() {
        // Normalized and Concordance/Discordance matrices columns
        this.displayedColumnsNorm = ['criterion', ...this.actions.map(a => a.id)];
        this.displayedColumnsConcordance = ['from', ...this.actions.map(a => a.id)];
        this.displayedColumnsDiscordance = ['from', ...this.actions.map(a => a.id)];
        this.displayedColumnsOutranking = ['from', 'to', 'concordance', 'discordance', 'result'];

        // Build outranking table data
        this.outrankingTableData = this.result!.outrankingRelations.map(rel => ({
            from: this.getActionName(rel.from),
            to: this.getActionName(rel.to),
            concordance: rel.concordance.toFixed(4),
            discordance: rel.discordance.toFixed(4),
            result: rel.outranks ? '✓ Surpasses' : '✗ No'
        }));
    }

    getActionName(id: string): string {
        return this.actions.find(a => a.id === id)?.name || id;
    }

    getCriterionName(id: string): string {
        return this.criteria.find(c => c.id === id)?.name || id;
    }

    getNormalizedRowData(criterion: Criterion): any {
        const row: any = { criterion: this.getCriterionName(criterion.id) };
        this.actions.forEach(action => {
            row[action.id] = this.result?.normalizedMatrix[action.id][criterion.id]?.toFixed(4) || '0';
        });
        return row;
    }

    getConcordanceRowData(fromAction: Action): any {
        const row: any = { from: fromAction.name };
        this.actions.forEach(toAction => {
            const value = this.result?.concordanceMatrix[fromAction.id][toAction.id];
            row[toAction.id] = value?.toFixed(4) || '0';
        });
        return row;
    }

    getDiscordanceRowData(fromAction: Action): any {
        const row: any = { from: fromAction.name };
        this.actions.forEach(toAction => {
            const value = this.result?.discordanceMatrix[fromAction.id][toAction.id];
            row[toAction.id] = value?.toFixed(4) || '0';
        });
        return row;
    }

    get normalizedData() {
        return this.criteria;
    }

    get concordanceData() {
        return this.actions;
    }

    get discordanceData() {
        return this.actions;
    }

    get kernelActions(): string[] {
        if (!this.result || !this.result.kernel) return [];
        return this.result.kernel.map(id => this.getActionName(id));
    }

    get incomparablePairs(): string[] {
        if (!this.result || !this.result.incomparables) return [];
        return this.result.incomparables.map(([a, b]) =>
            `${this.getActionName(a)} ⟺ ${this.getActionName(b)}`
        );
    }
}
