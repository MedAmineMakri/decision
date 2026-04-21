import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Action, ELECTREResult } from '../../services/electre.service';

@Component({
    selector: 'app-graph',
    standalone: true,
    imports: [CommonModule, FormsModule, MatCardModule],
    templateUrl: './graph.component.html',
    styleUrls: ['./graph.component.css']
})
export class GraphComponent implements OnInit, OnChanges {
    @Input() result: ELECTREResult | null = null;
    @Input() actions: Action[] = [];
    @Input() concordanceThreshold: number = 0.75;
    @Input() discordanceThreshold: number = 0.25;

    svgContent: SafeHtml = '';
    kernelActionNames: string[] = [];
    displayedEdgeCount = 0;
    totalComparisons = 0;

    constructor(private sanitizer: DomSanitizer) { }

    ngOnInit() {
        this.renderGraph();
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['result'] || changes['actions'] || changes['concordanceThreshold'] || changes['discordanceThreshold']) {
            this.renderGraph();
        }
    }

    updateThreshold(type: 'concordance' | 'discordance') {
        this.renderGraph();
    }

    private renderGraph() {
        if (!this.result || this.actions.length === 0) {
            this.svgContent = '';
            this.kernelActionNames = [];
            this.displayedEdgeCount = 0;
            this.totalComparisons = 0;
            return;
        }

        const nodes = this.actions.map((a) => ({ id: a.id, name: a.name }));
        const edges: Array<{ from: string; to: string; concordance: number; discordance: number }> = [];

        for (const from of this.actions) {
            for (const to of this.actions) {
                if (from.id === to.id) continue;
                const c = this.result.concordanceMatrix[from.id]?.[to.id] ?? 0;
                const d = this.result.discordanceMatrix[from.id]?.[to.id] ?? 1;
                if (c >= this.concordanceThreshold && d <= this.discordanceThreshold) {
                    edges.push({ from: from.id, to: to.id, concordance: c, discordance: d });
                }
            }
        }

        this.totalComparisons = this.actions.length * (this.actions.length - 1);
        this.displayedEdgeCount = edges.length;

        const incomingCount = new Map<string, number>();
        this.actions.forEach((a) => incomingCount.set(a.id, 0));
        edges.forEach((e) => incomingCount.set(e.to, (incomingCount.get(e.to) || 0) + 1));

        const kernelIds = this.actions
            .filter((a) => (incomingCount.get(a.id) || 0) === 0)
            .map((a) => a.id);

        this.kernelActionNames = this.actions
            .filter((a) => kernelIds.includes(a.id))
            .map((a) => a.name);

        this.svgContent = this.sanitizer.bypassSecurityTrustHtml(
            this.buildSvg(nodes, edges, kernelIds)
        );
    }

    private buildSvg(
        nodes: Array<{ id: string; name: string }>,
        edges: Array<{ from: string; to: string; concordance: number; discordance: number }>,
        kernelIds: string[]
    ): string {
        const width = 900;
        const height = 560;
        const padding = 70;
        const radius = Math.max(120, Math.min(width, height) / 2 - padding);
        const centerX = width / 2;
        const centerY = height / 2;

        const position = new Map<string, { x: number; y: number }>();
        nodes.forEach((node, index) => {
            const angle = (index / nodes.length) * 2 * Math.PI - Math.PI / 2;
            position.set(node.id, {
                x: centerX + radius * Math.cos(angle),
                y: centerY + radius * Math.sin(angle)
            });
        });

        let svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="outranking-graph">`;
        svg += `<defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill="#667eea" />
            </marker>
        </defs>`;

        svg += `<rect x="0" y="0" width="${width}" height="${height}" rx="10" ry="10" fill="#ffffff" stroke="#d7dbea" />`;

        edges.forEach((edge) => {
            const from = position.get(edge.from);
            const to = position.get(edge.to);
            if (!from || !to) return;

            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const r = 34;

            const x1 = from.x + ux * r;
            const y1 = from.y + uy * r;
            const x2 = to.x - ux * r;
            const y2 = to.y - uy * r;

            svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#667eea" stroke-width="2" marker-end="url(#arrowhead)" />`;
        });

        nodes.forEach((node) => {
            const pos = position.get(node.id);
            if (!pos) return;

            const inKernel = kernelIds.includes(node.id);
            const fill = inKernel ? '#764ba2' : '#667eea';
            const stroke = inKernel ? '#f093fb' : '#4f6ad8';

            svg += `<circle cx="${pos.x}" cy="${pos.y}" r="32" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />`;
            svg += `<text x="${pos.x}" y="${pos.y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">${this.escapeXml(node.name)}</text>`;
        });

        svg += `<g transform="translate(20, 24)">
            <text x="0" y="0" font-size="13" font-weight="700" fill="#333">Légende</text>
            <circle cx="8" cy="20" r="6" fill="#764ba2" stroke="#f093fb" stroke-width="2" />
            <text x="22" y="24" font-size="12" fill="#333">Noyau</text>
            <circle cx="8" cy="42" r="6" fill="#667eea" stroke="#4f6ad8" stroke-width="2" />
            <text x="22" y="46" font-size="12" fill="#333">Alternatives</text>
        </g>`;

        svg += `</svg>`;
        return svg;
    }

    private escapeXml(value: string): string {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
}
