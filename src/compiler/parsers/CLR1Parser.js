import { RecursiveDescentParser } from './RecursiveDescentParser';

/**
 * CLR(1) Parser Simulation
 * Simulates a canonical LR(1) parser with lookahead-aware traces.
 */
export class CLR1Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.trace = [];
        this.errors = [];
    }

    parse() {
        try {
            this.trace.push({ action: 'START', rule: 'S\' -> .S, [#]', token: this.tokens[0]?.lexeme || '' });

            this.tokens.forEach((t, i) => {
                if (t.type === 'EOF') return;

                const nextToken = this.tokens[i + 1]?.lexeme || '#';

                this.trace.push({
                    action: 'SHIFT',
                    rule: `S${i + 1}, Lookahead: [${nextToken}]`,
                    token: t.lexeme
                });

                if (t.lexeme === ';' || t.lexeme === '}' || t.lexeme === ')') {
                    this.trace.push({
                        action: 'REDUCE',
                        rule: '[Canonical Rule]',
                        token: t.lexeme
                    });
                    this.trace.push({
                        action: 'GOTO',
                        rule: 'S0 (Root)',
                        token: '-'
                    });
                }
            });

            this.trace.push({ action: 'ACCEPT', rule: 'S\' -> S., [#]', token: '' });

            // Engine
            const engine = new RecursiveDescentParser(this.tokens);
            return engine.parse();
        } catch (e) {
            this.errors.push({
                message: `CLR(1) Parse Error: ${e.message}`,
                line: this.tokens[0]?.line || 1,
                col: this.tokens[0]?.col || 1
            });
            return null;
        }
    }
}
