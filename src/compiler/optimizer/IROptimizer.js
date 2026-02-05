export class IROptimizer {
    constructor(ir) {
        this.ir = JSON.parse(JSON.stringify(ir));
    }

    optimize() {
        let changed = true;
        let passCount = 0;
        const MAX_PASSES = 10; // Prevent infinite loops

        while (changed && passCount < MAX_PASSES) {
            const initialIr = JSON.stringify(this.ir);
            
            this.peepholeOptimization();
            this.constantFolding();
            this.algebraicSimplification();
            this.copyPropagation();
            this.deadCodeElimination();

            const finalIr = JSON.stringify(this.ir);
            changed = initialIr !== finalIr;
            passCount++;
        }

        return this.ir;
    }

    constantFolding() {
        this.ir = this.ir.map(inst => {
            if (['+', '-', '*', '/', '==', '!=', '<', '>', '<=', '>='].includes(inst.op)) {
                const v1 = parseFloat(inst.arg1);
                const v2 = parseFloat(inst.arg2);

                if (!isNaN(v1) && !isNaN(v2)) {
                    let result;
                    switch (inst.op) {
                        case '+': result = v1 + v2; break;
                        case '-': result = v1 - v2; break;
                        case '*': result = v1 * v2; break;
                        case '/': result = v1 / v2; break;
                        case '==': result = v1 === v2; break;
                        case '!=': result = v1 !== v2; break;
                        case '<': result = v1 < v2; break;
                        case '>': result = v1 > v2; break;
                        case '<=': result = v1 <= v2; break;
                        case '>=': result = v1 >= v2; break;
                    }
                    return { op: '=', arg1: result, arg2: null, result: inst.result };
                }
            }
            return inst;
        });
    }

    algebraicSimplification() {
        this.ir = this.ir.map(inst => {
            const { op, arg1, arg2, result } = inst;
            
            // x + 0 = x, 0 + x = x
            if (op === '+') {
                if (arg1 == 0) return { op: '=', arg1: arg2, arg2: null, result };
                if (arg2 == 0) return { op: '=', arg1: arg1, arg2: null, result };
            }
            // x - 0 = x
            if (op === '-') {
                if (arg2 == 0) return { op: '=', arg1: arg1, arg2: null, result };
            }
            // x * 1 = x, 1 * x = x
            if (op === '*') {
                if (arg1 == 1) return { op: '=', arg1: arg2, arg2: null, result };
                if (arg2 == 1) return { op: '=', arg1: arg1, arg2: null, result };
                // x * 0 = 0, 0 * x = 0
                if (arg1 == 0 || arg2 == 0) return { op: '=', arg1: 0, arg2: null, result };
            }
            // x / 1 = x
            if (op === '/') {
                if (arg2 == 1) return { op: '=', arg1: arg1, arg2: null, result };
            }
            
            return inst;
        });
    }

    copyPropagation() {
        let values = new Map();
        this.ir = this.ir.map(inst => {
            // Reset propagation on labels/gotos as we don't do full dataflow analysis
            if (inst.op === 'LABEL' || inst.op === 'GOTO') {
                values = new Map();
                return inst;
            }

            // Replace arguments with propagated values if available
            let newArg1 = inst.arg1;
            let newArg2 = inst.arg2;

            if (values.has(inst.arg1)) newArg1 = values.get(inst.arg1);
            if (values.has(inst.arg2)) newArg2 = values.get(inst.arg2);

            const newInst = { ...inst, arg1: newArg1, arg2: newArg2 };

            // Start tracking simple copies: var = literal or var = var
            if (inst.op === '=' && (typeof inst.arg1 !== 'string' || !inst.arg1.startsWith('t'))) {
                // If it's a constant or a real variable, we can propagate it
                if (typeof inst.arg1 !== 'string' || !isNaN(parseFloat(inst.arg1))) {
                    values.set(inst.result, inst.arg1);
                }
            } else {
                // If the variable is redefined in a complex way, stop tracking it
                values.delete(inst.result);
            }

            return newInst;
        });
    }

    peepholeOptimization() {
        // Look for:
        // tX = arg1 op arg2
        // var = tX
        // and replace with: var = arg1 op arg2
        for (let i = 0; i < this.ir.length - 1; i++) {
            const inst1 = this.ir[i];
            const inst2 = this.ir[i + 1];

            if (inst1.result.startsWith('t') &&
                inst2.op === '=' &&
                inst2.arg1 === inst1.result &&
                !inst2.result.startsWith('t')) {

                // Check if tX is used later. If not, we can merge.
                const tempUsedLater = this.ir.slice(i + 2).some(inst =>
                    inst.arg1 === inst1.result || inst.arg2 === inst1.result
                );

                if (!tempUsedLater) {
                    inst1.result = inst2.result;
                    this.ir.splice(i + 1, 1);
                    i--; // Re-check this index
                }
            }
        }
    }

    deadCodeElimination() {
        // Basic: remove unused temporaries (t0, t1, etc.)
        const usedVariables = new Set();
        this.ir.forEach(inst => {
            if (inst.arg1 !== null) usedVariables.add(String(inst.arg1));
            if (inst.arg2 !== null) usedVariables.add(String(inst.arg2));
        });

        this.ir = this.ir.filter(inst => {
            if (inst.op === '=' && typeof inst.result === 'string' && inst.result.startsWith('t')) {
                return usedVariables.has(inst.result);
            }
            return true;
        });
    }
}