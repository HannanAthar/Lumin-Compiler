import { GrammarProcessor, GRAMMAR, mapTokenToSymbol } from './GrammarEngine';
import { ASTNodeKind, createNode } from '../grammar/AST';

export class LL1Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.processor = new GrammarProcessor(GRAMMAR);
        this.table = {};
        this.trace = [];
        this.errors = [];
        this.buildTable();
    }

    buildTable() {
        GRAMMAR.productions.forEach((p, index) => {
            const first = this.processor.getFirst(p.right);
            first.forEach(symbol => {
                if (symbol !== 'epsilon') {
                    this.setTable(p.left, symbol, index);
                } else {
                    const follow = this.processor.follow[p.left];
                    if (follow) {
                        follow.forEach(fSymbol => {
                            this.setTable(p.left, fSymbol, index);
                        });
                    }
                }
            });
        });
    }

    setTable(nt, t, index) {
        if (!this.table[nt]) this.table[nt] = {};
        this.table[nt][t] = index;
    }

    parse() {
        if (this.tokens.length <= 1) return null; // Only EOF
        this.pos = 0;
        try {
            const result = this.parseNonTerminal(GRAMMAR.start);
            return result;
        } catch (e) {
            if (this.errors.length === 0) {
                this.errors.push({
                    message: e.message || 'LL(1) parse error',
                    line: this.tokens[this.pos]?.line || 1,
                    col: this.tokens[this.pos]?.col || 1
                });
            }
            return null;
        }
    }

    parseNonTerminal(nt) {
        const token = this.tokens[this.pos];
        const symbol = mapTokenToSymbol(token);
        const prodIndex = this.table[nt]?.[symbol];

        if (prodIndex === undefined) {
            throw new Error(`Unexpected token "${token.lexeme}" for rule ${nt}. Expected one of: ${Object.keys(this.table[nt] || {}).join(', ')}`);
        }

        const prod = GRAMMAR.productions[prodIndex];
        this.trace.push({ action: 'Apply', rule: `${nt} -> ${prod.right.join(' ') || 'ε'}`, token: token.lexeme });

        const results = [];
        const startPos = token.start;

        for (const item of prod.right) {
            if (GRAMMAR.nonTerminals.includes(item)) {
                const res = this.parseNonTerminal(item);
                if (res) {
                    if (Array.isArray(res)) results.push(...res);
                    else results.push(res);
                }
            } else {
                const currentToken = this.tokens[this.pos];
                if (mapTokenToSymbol(currentToken) === item) {
                    this.pos++;
                    // Carry terminals that have values
                    const isTypeOrValue = ['ID', 'NUM_INT', 'NUM_FLOAT', 'true', 'false', 'int', 'float', 'bool'].includes(item);
                    const isOperator = ['+', '-', '*', '/', '==', '!=', '<', '>', '<=', '>='].includes(item);

                    if (isTypeOrValue) {
                        let type = 'int';
                        if (item === 'NUM_FLOAT') type = 'float';
                        if (item === 'true' || item === 'false') type = 'bool';
                        if (['int', 'float', 'bool'].includes(item)) type = 'type';

                        results.push(createNode(
                            item === 'ID' ? ASTNodeKind.IDENTIFIER : (type === 'type' ? ASTNodeKind.TYPE : ASTNodeKind.LITERAL),
                            [],
                            {
                                value: ['ID', 'int', 'float', 'bool'].includes(item) ? currentToken.lexeme : (type === 'int' ? parseInt(currentToken.lexeme) : (type === 'float' ? parseFloat(currentToken.lexeme) : currentToken.lexeme === 'true')),
                                type: type,
                                start: currentToken.start,
                                end: currentToken.end
                            }
                        ));
                    } else if (isOperator) {
                        results.push(createNode(ASTNodeKind.LITERAL, [], {
                            value: currentToken.lexeme,
                            type: 'operator',
                            start: currentToken.start,
                            end: currentToken.end
                        }));
                    }
                } else {
                    throw new Error(`Expected "${item}" but found "${currentToken.lexeme}"`);
                }
            }
        }

        const endPos = this.tokens[Math.max(0, this.pos - 1)].end;
        return this.mapToASTNode(nt, results.filter(Boolean), startPos, endPos);
    }

    foldBinaryExpr(children) {
        if (children.length <= 1) return children[0];
        let left = children[0];
        for (let i = 1; i < children.length; i += 2) {
            const op = children[i];
            const right = children[i + 1];
            if (!right) break;
            left = createNode(ASTNodeKind.BINARY_EXPR, [left, right], {
                value: op.metadata.value,
                start: left.metadata.start,
                end: right.metadata.end
            });
        }
        return left;
    }

    mapToASTNode(nt, children, start, end) {
        switch (nt) {
            case 'Program':
            case 'StmtList':
                if (nt === 'Program') return createNode(ASTNodeKind.PROGRAM, children, { start, end });
                return children;

            case 'Stmt':
                return children[0];

            case 'VarDecl':
                return createNode(ASTNodeKind.VAR_DECL, [children[0], children[1], children[2]], { start, end });

            case 'Assignment':
                return createNode(ASTNodeKind.ASSIGNMENT, [children[0], children[1]], { start, end });

            case 'IfStmt':
                // children: [Expr, Stmt, ElsePart]
                return createNode(ASTNodeKind.IF_STMT, children, { start, end });

            case 'WhileStmt':
                return createNode(ASTNodeKind.WHILE_STMT, children, { start, end });

            case 'PrintStmt':
                return createNode(ASTNodeKind.PRINT_STMT, children, { start, end });

            case 'Block':
                return createNode(ASTNodeKind.BLOCK, children, { start, end });

            case 'ElsePart':
                return children;

            case 'Type':
                return children[0];

            case 'Expr':
            case 'Equality':
            case 'Relational':
            case 'Additive':
            case 'Multiplicative':
                return this.foldBinaryExpr(children);

            case 'Primary':
                if (children.length === 1) return children[0];
                return children.find(c => c.kind !== ASTNodeKind.LITERAL || (c.metadata.type !== 'operator' && c.metadata.value !== '(' && c.metadata.value !== ')'));

            case 'EqTail':
            case 'RelTail':
            case 'AddTail':
            case 'MulTail':
                return children;

            default:
                return children.length === 1 ? children[0] : children;
        }
    }
}
