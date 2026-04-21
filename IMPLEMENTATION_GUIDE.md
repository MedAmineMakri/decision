# ELECTRE I Decision Support System - Complete Implementation

## Project Overview

A comprehensive web-based Multi-Criteria Decision Analysis (MCDA) tool implementing the ELECTRE I methodology for selecting optimal actions based on concordance and discordance relations.

## Architecture & Components

### 1. **ELECTRE I Service** (`src/app/services/electre.service.ts`)
Core calculation engine implementing all ELECTRE I formulas:
- **Matrix Normalization**: Handles both maximization and minimization criteria
- **Concordance Index**: C(a,b) = Σ w_j where g_j(a) ≥ g_j(b)
- **Discordance Index**: D(a,b) = max_j(g_j(b) - g_j(a)) / d
- **Outranking Relations**: a surpasses b if C(a,b) ≥ SC AND D(a,b) ≤ SD
- **Kernel Finding**: Identifies the set of best actions
- **Incomparability Detection**: Flags incomparable action pairs

### 2. **Input Component** (`src/app/components/input/`)
User-friendly data entry interface with:
- **Actions Management**: Add/remove actions dynamically
- **Criteria Definition**: Set criteria with direction (maximize/minimize) and weights
- **Weight Normalization**: Automatic normalization ensuring Σw_j = 1
- **Decision Matrix**: Grid-based value entry for all action-criterion pairs
- **Threshold Configuration**: Adjust concordance (0.5-1) and discordance (0-0.5) thresholds
- **Example Data**: Pre-loaded car selection scenario for demonstration

**Key Methods**:
- `addAction()`, `removeAction()`: Manage available options
- `addCriterion()`, `removeCriterion()`: Manage evaluation criteria
- `normalizeWeights()`: Ensures weight sum = 1
- `isDataValid()`: Comprehensive validation before calculation

### 3. **Calculations Display Component** (`src/app/components/calculations/`)
Professional tabular display of all ELECTRE I calculations:
- **Normalized Matrix Tab**: Shows normalized values [0,1]
- **Concordance Matrix Tab**: C(a,b) index for all pairs
- **Discordance Matrix Tab**: D(a,b) index for all pairs
- **Outranking Relations Tab**: Detailed surpassing table with:
  - From/To actions
  - Concordance & Discordance values
  - Binary result (Surpasses / Incomparable)
- **Results Summary**: Highlights kernel and incomparable pairs with color coding

**Features**:
- Tabbed interface for organized navigation
- Professional Material Design tables
- Color-coded concordance (green) and discordance (pink) cells
- Result cells color-coded: green for outranking, orange for incomparable

### 4. **Graph Visualization Component** (`src/app/components/graph/`)
Interactive directed graph using vis-network library:
- **Nodes**: Actions represented as colored circles/stars
  - Star shape + green color = Kernel member (optimal)
  - Circle shape + blue color = Non-selected action
- **Edges**: Red arrows show outranking relations (a surpasses b)
- **Interactive Features**:
  - Drag nodes to reposition
  - Scroll to zoom in/out
  - Pan with mouse movement
  - Hover for relationship details
  - Physics-based layout (Barnes-Hut algorithm)
- **Legend**: Shows node types and edge meanings
- **Statistics**: Displays count of outranking relations

### 5. **Main App Component** (`src/app/app.component.ts`)
Application orchestrator handling:
- Input form display
- Data processing and calculation triggering
- Results view management
- Error handling and display
- Navigation between input and results

## Data Flow

```
User Input
    ↓
InputComponent (data validation)
    ↓
ELECTREService.calculate()
    ├→ normalizeMatrix()
    ├→ calculateConcordanceMatrix()
    ├→ calculateDiscordanceMatrix()
    ├→ calculateOutrankingRelations()
    ├→ findKernel()
    └→ findIncomparables()
    ↓
ELECTREResult object
    ↓
├→ CalculationsComponent (professional tables)
└→ GraphComponent (interactive visualization)
```

## ELECTRE I Formulas Implemented

### Matrix Normalization
- **Maximization**: r_ij = x_ij / max_j(x_ij)
- **Minimization**: r_ij = min_j(x_ij) / x_ij

### Concordance Index
```
C(a,b) = Σ w_j  for all j where g_j(a) ≥ g_j(b)
Range: [0, 1]
```

### Discordance Index
```
D(a,b) = max_j{g_j(b) - g_j(a)} / d
where d = max(g_j) - min(g_j) overall
Range: [0, 1]
```

### Outranking Relation
```
a S b (a surpasses b) ⟺ 
  C(a,b) ≥ SC AND D(a,b) ≤ SD
```

### Kernel Properties
1. **Internal Stability**: No kernel element surpasses another
2. **External Stability**: All external actions are surpassed by ≥1 kernel element

## Technology Stack

- **Framework**: Angular 19 (Standalone Components)
- **UI Components**: Angular Material 19
- **Visualization**: vis-network (physics-based graph layout)
- **Language**: TypeScript
- **Styling**: CSS3 with responsive design
- **State Management**: Angular Services + Component properties

## Key Features

✓ **Data Validation**: Ensures weight sum = 1, complete matrix fill
✓ **Professional Tables**: Color-coded matrices for easy interpretation
✓ **Interactive Graphs**: Physics-based node layout, draggable interface
✓ **Sensitivity Analysis**: Adjust thresholds to explore solution space
✓ **Error Handling**: User-friendly error messages for invalid inputs
✓ **Example Data**: Pre-loaded car selection scenario
✓ **Responsive Design**: Works on desktop and tablet sizes
✓ **Export-Ready**: Tables can be copied/printed directly

## File Structure

```
ELECTRE_I/
├── src/
│   ├── app/
│   │   ├── services/
│   │   │   └── electre.service.ts          (Core calculations)
│   │   ├── components/
│   │   │   ├── input/
│   │   │   │   ├── input.component.ts      (Data entry)
│   │   │   │   ├── input.component.html
│   │   │   │   └── input.component.css
│   │   │   ├── calculations/
│   │   │   │   ├── calculations.component.ts (Results tables)
│   │   │   │   ├── calculations.component.html
│   │   │   │   └── calculations.component.css
│   │   │   └── graph/
│   │   │       ├── graph.component.ts      (Graph viz)
│   │   │       ├── graph.component.html
│   │   │       └── graph.component.css
│   │   ├── app.component.ts                (Main orchestrator)
│   │   ├── app.component.html
│   │   ├── app.component.css
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── styles.css                          (Global styles + Material theme)
│   ├── index.html
│   └── main.ts
├── package.json
└── angular.json
```

## Usage Example

### Scenario: Selecting a Car
1. **Actions**: Honda Civic, Toyota Corolla, Ford Focus, BMW 3 Series
2. **Criteria**:
   - Price (minimize): weight 30%
   - Fuel Efficiency (maximize): weight 25%
   - Performance (maximize): weight 25%
   - Comfort (maximize): weight 20%
3. **Thresholds**: SC = 0.75, SD = 0.25
4. **Result**: Identifies best car(s) considering all criteria

## Known Warnings

Minor TypeScript warnings about optional chaining operators in templates (within guarded `*ngIf` blocks) - these are harmless and don't affect functionality.

## Future Enhancements

- Export results to PDF/Excel
- Sensitivity analysis graphs (tornado diagrams)
- Batch analysis of multiple scenarios
- Undo/Redo functionality
- Advanced threshold tuning widget
- Data import from CSV/Excel

## Running the Application

```bash
cd ELECTRE_I
ng serve --port 4300 --open
```

Navigate to `http://localhost:4300` in your browser.

## Credits

Implementation follows the ELECTRE I methodology as described in Roy's seminal work on multi-criteria decision making. The decision support system is built for educational and professional decision-making scenarios.

---

**Status**: Production-ready with full calculation engine, UI components, and visualization system ✓
