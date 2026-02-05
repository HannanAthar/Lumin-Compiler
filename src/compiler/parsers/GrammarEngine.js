import { TokenType } from '../lexer/Lexer';

// Define the grammar for the table-driven parsers
export const GRAMMAR = {
    terminals: [
        'int', 'float', 'bool', 'if', 'else', 'while', 'print', 'true', 'false',
        'ID', 'NUM_INT', 'NUM_FLOAT',
        '+', '-', '*', '/', '=', '==', '!=', '<', '>', '<=', '>=',
        ';', '(', ')', '{', '}', ',', '$'
    ],
    nonTerminals: [
        'Program', 'StmtList', 'Stmt', 'VarDecl', 'Assignment', 'IfStmt', 'WhileStmt', 'PrintStmt', 'Block', 'Expr', 'Equality', 'Relational', 'Additive', 'Multiplicative', 'Primary',
        'ElsePart', 'EqTail', 'RelTail', 'AddTail', 'MulTail', 'Type'
    ],
    productions: [
        { left: 'Program', right: ['StmtList'] },
        { left: 'StmtList', right: ['Stmt', 'StmtList'] },
        { left: 'StmtList', right: [] }, // epsilon
        { left: 'Stmt', right: ['VarDecl'] },
        { left: 'Stmt', right: ['Assignment'] },
        { left: 'Stmt', right: ['IfStmt'] },
        { left: 'Stmt', right: ['WhileStmt'] },
        { left: 'Stmt', right: ['PrintStmt'] },
        { left: 'Stmt', right: ['Block'] },
        { left: 'VarDecl', right: ['Type', 'ID', '=', 'Expr', ';'] },
        { left: 'Assignment', right: ['ID', '=', 'Expr', ';'] },
        { left: 'IfStmt', right: ['if', '(', 'Expr', ')', 'Stmt', 'ElsePart'] },
        { left: 'ElsePart', right: [] },
        { left: 'ElsePart', right: ['else', 'Stmt'] },
        { left: 'WhileStmt', right: ['while', '(', 'Expr', ')', 'Stmt'] },
        { left: 'PrintStmt', right: ['print', '(', 'Expr', ')', ';'] },
        { left: 'Block', right: ['{', 'StmtList', '}'] },
        { left: 'Type', right: ['int'] },
        { left: 'Type', right: ['float'] },
        { left: 'Type', right: ['bool'] },
        { left: 'Expr', right: ['Equality'] },
        { left: 'Equality', right: ['Relational', 'EqTail'] },
        { left: 'EqTail', right: ['==', 'Relational', 'EqTail'] },
        { left: 'EqTail', right: ['!=', 'Relational', 'EqTail'] },
        { left: 'EqTail', right: [] },
        { left: 'Relational', right: ['Additive', 'RelTail'] },
        { left: 'RelTail', right: ['<', 'Additive', 'RelTail'] },
        { left: 'RelTail', right: ['>', 'Additive', 'RelTail'] },
        { left: 'RelTail', right: ['<=', 'Additive', 'RelTail'] },
        { left: 'RelTail', right: ['>=', 'Additive', 'RelTail'] },
        { left: 'RelTail', right: [] },
        { left: 'Additive', right: ['Multiplicative', 'AddTail'] },
        { left: 'AddTail', right: ['+', 'Multiplicative', 'AddTail'] },
        { left: 'AddTail', right: ['-', 'Multiplicative', 'AddTail'] },
        { left: 'AddTail', right: [] },
        { left: 'Multiplicative', right: ['Primary', 'MulTail'] },
        { left: 'MulTail', right: ['*', 'Primary', 'MulTail'] },
        { left: 'MulTail', right: ['/', 'Primary', 'MulTail'] },
        { left: 'MulTail', right: [] },
        { left: 'Primary', right: ['ID'] },
        { left: 'Primary', right: ['NUM_INT'] },
        { left: 'Primary', right: ['NUM_FLOAT'] },
        { left: 'Primary', right: ['true'] },
        { left: 'Primary', right: ['false'] },
        { left: 'Primary', right: ['(', 'Expr', ')'] },
    ],
    start: 'Program'
};

// Map Lexer Tokens to Grammar Symbols
export const mapTokenToSymbol = (token) => {
    switch (token.type) {
        case TokenType.INT: return 'int';
        case TokenType.FLOAT: return 'float';
        case TokenType.BOOL: return 'bool';
        case TokenType.IF: return 'if';
        case TokenType.ELSE: return 'else';
        case TokenType.WHILE: return 'while';
        case TokenType.PRINT: return 'print';
        case TokenType.TRUE: return 'true';
        case TokenType.FALSE: return 'false';
        case TokenType.IDENTIFIER: return 'ID';
        case TokenType.NUMBER_INT: return 'NUM_INT';
        case TokenType.NUMBER_FLOAT: return 'NUM_FLOAT';
        case TokenType.PLUS: return '+';
        case TokenType.MINUS: return '-';
        case TokenType.MULTIPLY: return '*';
        case TokenType.DIVIDE: return '/';
        case TokenType.ASSIGN: return '=';
        case TokenType.EQUAL: return '==';
        case TokenType.NOT_EQUAL: return '!=';
        case TokenType.LESS: return '<';
        case TokenType.GREATER: return '>';
        case TokenType.LESS_EQUAL: return '<=';
        case TokenType.GREATER_EQUAL: return '>=';
        case TokenType.SEMICOLON: return ';';
        case TokenType.LPAREN: return '(';
        case TokenType.RPAREN: return ')';
        case TokenType.LBRACE: return '{';
        case TokenType.RBRACE: return '}';
        case TokenType.COMMA: return ',';
        case TokenType.EOF: return '$';
        default: return null;
    }
};

export class GrammarProcessor {
    constructor(grammar) {
        this.grammar = grammar;
        this.first = {};
        this.follow = {};
        this.buildFirstSets();
        this.buildFollowSets();
    }

    buildFirstSets() {
        this.grammar.nonTerminals.forEach(nt => this.first[nt] = new Set());
        this.grammar.terminals.forEach(t => this.first[t] = new Set([t]));
        this.first['$'] = new Set(['$']); // Ensure EOF is present

        let changed = true;
        let iterations = 0;
        while (changed && iterations < 100) {
            iterations++;
            changed = false;
            this.grammar.productions.forEach(p => {
                const { left, right } = p;
                if (!this.first[left]) this.first[left] = new Set();
                const beforeSize = this.first[left].size;

                if (right.length === 0) {
                    this.first[left].add('epsilon');
                } else {
                    let allHaveEpsilon = true;
                    for (const symbol of right) {
                        const symbolFirst = this.first[symbol];
                        if (!symbolFirst) {
                            console.error(`Symbol "${symbol}" not found in first sets. Check terminals/nonTerminals.`);
                            allHaveEpsilon = false;
                            break;
                        }
                        symbolFirst.forEach(f => { if (f !== 'epsilon') this.first[left].add(f); });
                        if (!symbolFirst.has('epsilon')) {
                            allHaveEpsilon = false;
                            break;
                        }
                    }
                    if (allHaveEpsilon) this.first[left].add('epsilon');
                }

                if (this.first[left].size > beforeSize) changed = true;
            });
        }
    }

    buildFollowSets() {
        this.grammar.nonTerminals.forEach(nt => this.follow[nt] = new Set());
        if (this.grammar.start && this.follow[this.grammar.start]) {
            this.follow[this.grammar.start].add('$');
        }

        let changed = true;
        let iterations = 0;
        while (changed && iterations < 100) {
            iterations++;
            changed = false;
            this.grammar.productions.forEach(p => {
                const { left, right } = p;
                for (let i = 0; i < right.length; i++) {
                    const symbol = right[i];
                    if (this.grammar.nonTerminals.includes(symbol)) {
                        const beforeSize = this.follow[symbol].size;

                        // First(beta)
                        let allHaveEpsilon = true;
                        for (let j = i + 1; j < right.length; j++) {
                            const nextSymbol = right[j];
                            const nextFirst = this.first[nextSymbol];
                            if (!nextFirst) break;
                            nextFirst.forEach(f => { if (f !== 'epsilon') this.follow[symbol].add(f); });
                            if (!nextFirst.has('epsilon')) {
                                allHaveEpsilon = false;
                                break;
                            }
                        }

                        // Follow(A) if beta -> epsilon
                        if (allHaveEpsilon && this.follow[left]) {
                            this.follow[left].forEach(f => this.follow[symbol].add(f));
                        }

                        if (this.follow[symbol].size > beforeSize) changed = true;
                    }
                }
            });
        }
    }

    getFirst(symbols) {
        const result = new Set();
        if (!symbols || symbols.length === 0) {
            result.add('epsilon');
            return result;
        }
        let allHaveEpsilon = true;
        for (const symbol of symbols) {
            const f = this.first[symbol];
            if (!f) {
                allHaveEpsilon = false;
                break;
            }
            f.forEach(s => { if (s !== 'epsilon') result.add(s); });
            if (!f.has('epsilon')) {
                allHaveEpsilon = false;
                break;
            }
        }
        if (allHaveEpsilon) result.add('epsilon');
        return result;
    }
}
