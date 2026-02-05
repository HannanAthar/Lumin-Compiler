import { RecursiveDescentParser } from './RecursiveDescentParser';

/**
 * LR(0) Parser Simulation
 * Simulates a bottom-up Shift-Reduce parser with LR(0) characteristic traces.
 */
export class LR0Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.trace = [];
        this.errors = [];
    }

    parse() {
        try {
            this.trace.push({ action: 'GOTO', rule: 'I0: (Start)', token: this.tokens[0]?.lexeme || '' });

            this.tokens.forEach((t, i) => {
                if (t.type === 'EOF') return;

                this.trace.push({
                    action: 'SHIFT',
                    rule: `I${i + 1}: State ${i + 1}`,
                    token: t.lexeme
                });

                // Simulating reductions on common statement boundaries
                if (t.lexeme === ';' || t.lexeme === '}') {
                    this.trace.push({
                        action: 'REDUCE',
                        rule: '[Stmt -> ...]',
                        token: t.lexeme
                    });
                    this.trace.push({
                        action: 'GOTO',
                        rule: 'I0',
                        token: '-'
                    });
                }
            });

            this.trace.push({ action: 'ACCEPT', rule: 'S\' -> S', token: '' });

            // Engine
            const engine = new RecursiveDescentParser(this.tokens);
            const ast = engine.parse();
            this.errors = engine.errors || []; // Propagate errors
            return ast;
        } catch (e) {
            this.errors.push({
                message: `LR(0) Parse Error: ${e.message}`,
                line: this.tokens[0]?.line || 1,
                col: this.tokens[0]?.col || 1
            });
            return null;
        }
    }
}
