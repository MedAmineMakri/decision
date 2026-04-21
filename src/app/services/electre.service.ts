import { Injectable } from '@angular/core';

export interface Action {
    id: string;
    name: string;
}

export interface Criterion {
    id: string;
    name: string;
    direction: 'maximize' | 'minimize';
    weight: number;
}

export interface DecisionMatrix {
    [actionId: string]: {
        [criterionId: string]: number;
    };
}

export interface NormalizedMatrix {
    [actionId: string]: {
        [criterionId: string]: number;
    };
}

export interface ConcordanceMatrix {
    [fromId: string]: {
        [toId: string]: number;
    };
}

export interface DiscordanceMatrix {
    [fromId: string]: {
        [toId: string]: number;
    };
}

export interface OutrankingRelation {
    from: string;
    to: string;
    concordance: number;
    discordance: number;
    outranks: boolean;
}

export interface ELECTREResult {
    normalizedMatrix: NormalizedMatrix;
    concordanceMatrix: ConcordanceMatrix;
    discordanceMatrix: DiscordanceMatrix;
    outrankingRelations: OutrankingRelation[];
    kernel: string[];
    incomparables: Array<[string, string]>;
}

@Injectable({
    providedIn: 'root'
})
export class ELECTREService {

    constructor() { }

    /**
     * Normalize the decision matrix based on criterion direction
     */
    normalizeMatrix(
        actions: Action[],
        criteria: Criterion[],
        decisionMatrix: DecisionMatrix
    ): NormalizedMatrix {
        const normalized: NormalizedMatrix = {};

        criteria.forEach(criterion => {
            // Get all values for this criterion
            const values = actions.map(action => decisionMatrix[action.id]?.[criterion.id] || 0);
            const maxValue = Math.max(...values);
            const minValue = Math.min(...values);
            const maxMinDiff = maxValue - minValue;

            actions.forEach(action => {
                if (!normalized[action.id]) {
                    normalized[action.id] = {};
                }

                const value = decisionMatrix[action.id]?.[criterion.id] || 0;

                if (criterion.direction === 'maximize') {
                    // For maximization: r_ij = x_ij / max_j
                    normalized[action.id][criterion.id] = maxValue > 0 ? value / maxValue : 0;
                } else {
                    // For minimization: r_ij = min_j / x_ij
                    normalized[action.id][criterion.id] = value > 0 ? minValue / value : 0;
                }
            });
        });

        return normalized;
    }

    /**
     * Calculate concordance index C(a, b)
     * Sum of weights where action 'a' is at least as good as action 'b'
     */
    calculateConcordanceMatrix(
        actions: Action[],
        criteria: Criterion[],
        normalizedMatrix: NormalizedMatrix
    ): ConcordanceMatrix {
        const concordance: ConcordanceMatrix = {};

        actions.forEach(actionA => {
            concordance[actionA.id] = {};

            actions.forEach(actionB => {
                if (actionA.id === actionB.id) {
                    concordance[actionA.id][actionB.id] = 1.0;
                } else {
                    let concordanceSum = 0;

                    criteria.forEach(criterion => {
                        const valueA = normalizedMatrix[actionA.id][criterion.id];
                        const valueB = normalizedMatrix[actionB.id][criterion.id];

                        // If a is at least as good as b, add the weight
                        if (valueA >= valueB) {
                            concordanceSum += criterion.weight;
                        }
                    });

                    concordance[actionA.id][actionB.id] = concordanceSum;
                }
            });
        });

        return concordance;
    }

    /**
     * Calculate discordance index D(a, b)
     * Maximum opposition normalized by the maximum range
     */
    calculateDiscordanceMatrix(
        actions: Action[],
        criteria: Criterion[],
        normalizedMatrix: NormalizedMatrix
    ): DiscordanceMatrix {
        const discordance: DiscordanceMatrix = {};

        // Calculate the maximum range for each criterion
        const maxRanges: { [key: string]: number } = {};
        criteria.forEach(criterion => {
            const values = actions.map(action => normalizedMatrix[action.id][criterion.id]);
            maxRanges[criterion.id] = Math.max(...values) - Math.min(...values);
        });

        // Calculate overall maximum range
        const overallMaxRange = Math.max(...Object.values(maxRanges));

        actions.forEach(actionA => {
            discordance[actionA.id] = {};

            actions.forEach(actionB => {
                if (actionA.id === actionB.id) {
                    discordance[actionA.id][actionB.id] = 0;
                } else {
                    let maxDiscordance = 0;

                    criteria.forEach(criterion => {
                        const valueA = normalizedMatrix[actionA.id][criterion.id];
                        const valueB = normalizedMatrix[actionB.id][criterion.id];

                        // Calculate disagreement
                        const disagreement = Math.max(0, valueB - valueA);
                        maxDiscordance = Math.max(maxDiscordance, disagreement);
                    });

                    // Normalize by maximum range
                    discordance[actionA.id][actionB.id] = overallMaxRange > 0 ? maxDiscordance / overallMaxRange : 0;
                }
            });
        });

        return discordance;
    }

    /**
     * Determine outranking relationships
     * a surpasses b if C(a,b) >= threshold_c AND D(a,b) <= threshold_d
     */
    calculateOutrankingRelations(
        actions: Action[],
        concordanceMatrix: ConcordanceMatrix,
        discordanceMatrix: DiscordanceMatrix,
        concordanceThreshold: number,
        discordanceThreshold: number
    ): OutrankingRelation[] {
        const relations: OutrankingRelation[] = [];

        actions.forEach(actionA => {
            actions.forEach(actionB => {
                if (actionA.id !== actionB.id) {
                    const c = concordanceMatrix[actionA.id][actionB.id];
                    const d = discordanceMatrix[actionA.id][actionB.id];
                    const outranks = c >= concordanceThreshold && d <= discordanceThreshold;

                    relations.push({
                        from: actionA.id,
                        to: actionB.id,
                        concordance: c,
                        discordance: d,
                        outranks
                    });
                }
            });
        });

        return relations;
    }

    /**
     * Find incomparable actions (neither surpasses the other)
     */
    findIncomparables(relations: OutrankingRelation[]): Array<[string, string]> {
        const incomparables: Array<[string, string]> = [];
        const checked = new Set<string>();

        relations.forEach(rel => {
            if (!rel.outranks) {
                const reverse = relations.find(r => r.from === rel.to && r.to === rel.from);
                const pairKey = [rel.from, rel.to].sort().join('-');

                if (reverse && !reverse.outranks && !checked.has(pairKey)) {
                    incomparables.push([rel.from, rel.to]);
                    checked.add(pairKey);
                }
            }
        });

        return incomparables;
    }

    /**
     * Find the kernel (maximal independent set)
     * No element of kernel surpasses another, and all external elements are surpassed by kernel elements
     */
    findKernel(
        actions: Action[],
        relations: OutrankingRelation[]
    ): string[] {
        const actionIds = actions.map(a => a.id);
        let kernel = [...actionIds];
        let changed = true;

        // Iteratively remove actions that are surpassed by others still in kernel
        while (changed) {
            changed = false;

            for (let i = kernel.length - 1; i >= 0; i--) {
                const action = kernel[i];

                // Check if this action is surpassed by any other action in the kernel
                const isSurpassed = kernel.some(other => {
                    if (action === other) return false;
                    const rel = relations.find(r => r.from === other && r.to === action);
                    return rel && rel.outranks;
                });

                if (isSurpassed) {
                    kernel.splice(i, 1);
                    changed = true;
                }
            }
        }

        // Verify external stability: all actions not in kernel should be surpassed by at least one kernel element
        const notInKernel = actionIds.filter(id => !kernel.includes(id));
        notInKernel.forEach(external => {
            const isSurpassed = kernel.some(kernelElement => {
                const rel = relations.find(r => r.from === kernelElement && r.to === external);
                return rel && rel.outranks;
            });

            // If not surpassed by kernel, add to kernel
            if (!isSurpassed && !kernel.includes(external)) {
                kernel.push(external);
            }
        });

        return kernel;
    }

    /**
     * Main calculation method combining all steps
     */
    calculate(
        actions: Action[],
        criteria: Criterion[],
        decisionMatrix: DecisionMatrix,
        concordanceThreshold: number,
        discordanceThreshold: number
    ): ELECTREResult {
        // Verify weights sum to 1
        const weightSum = criteria.reduce((sum, c) => sum + c.weight, 0);
        if (Math.abs(weightSum - 1.0) > 0.0001) {
            throw new Error(`Weights must sum to 1. Current sum: ${weightSum}`);
        }

        // Verify thresholds
        if (concordanceThreshold < 0.5 || concordanceThreshold > 1) {
            throw new Error('Concordance threshold must be between 0.5 and 1');
        }
        if (discordanceThreshold < 0 || discordanceThreshold > 0.5) {
            throw new Error('Discordance threshold must be between 0 and 0.5');
        }

        // Step 1: Normalize
        const normalizedMatrix = this.normalizeMatrix(actions, criteria, decisionMatrix);

        // Step 2: Calculate concordance
        const concordanceMatrix = this.calculateConcordanceMatrix(actions, criteria, normalizedMatrix);

        // Step 3: Calculate discordance
        const discordanceMatrix = this.calculateDiscordanceMatrix(actions, criteria, normalizedMatrix);

        // Step 4: Determine outranking
        const outrankingRelations = this.calculateOutrankingRelations(
            actions,
            concordanceMatrix,
            discordanceMatrix,
            concordanceThreshold,
            discordanceThreshold
        );

        // Step 5: Find kernel
        const kernel = this.findKernel(actions, outrankingRelations);

        // Step 6: Find incomparables
        const incomparables = this.findIncomparables(outrankingRelations);

        return {
            normalizedMatrix,
            concordanceMatrix,
            discordanceMatrix,
            outrankingRelations,
            kernel,
            incomparables
        };
    }
}
