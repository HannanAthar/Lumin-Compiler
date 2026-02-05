export class Symbol {
    constructor(name, type, scope, metadata = {}) {
        this.name = name;
        this.type = type; // int, float, bool
        this.scope = scope;
        this.metadata = metadata;
    }
}

export class Scope {
    constructor(parent = null) {
        this.symbols = new Map();
        this.parent = parent;
        this.children = [];
        if (parent) parent.children.push(this);
    }

    define(name, type, metadata) {
        if (this.symbols.has(name)) return false;
        this.symbols.set(name, new Symbol(name, type, this, metadata));
        return true;
    }

    resolve(name) {
        if (this.symbols.has(name)) return this.symbols.get(name);
        if (this.parent) return this.parent.resolve(name);
        return null;
    }
}

export class SemanticAnalyzer {
    constructor(ast) {
        this.ast = ast;
        this.globalScope = new Scope();
        this.currentScope = this.globalScope;
        this.errors = [];
        this.symbolTableList = []; // For UI display
    }

    analyze() {
        if (!this.ast) return { errors: [], symbols: [] };
        this.visit(this.ast);
        this.flattenSymbolTable(this.globalScope, 'Global');
        return { errors: this.errors, symbols: this.symbolTableList };
    }

    flattenSymbolTable(scope, scopeId) {
        scope.symbols.forEach(sym => {
            this.symbolTableList.push({
                name: sym.name,
                type: sym.type,
                scope: scopeId,
            });
        });
        scope.children.forEach((child, i) => this.flattenSymbolTable(child, `${scopeId} -> Block${i + 1}`));
    }

    visit(node) {
        if (!node) return;

        switch (node.kind) {
            case 'Program':
            case 'Block': {
                const prevScope = this.currentScope;
                if (node.kind === 'Block') this.currentScope = new Scope(prevScope);
                node.children.forEach(c => this.visit(c));
                if (node.kind === 'Block') this.currentScope = prevScope;
                break;
            }

            case 'VarDecl': {
                const type = node.children[0].metadata.value;
                const idNode = node.children[1];
                const expr = node.children[2];
                const exprType = this.visit(expr);

                if (!this.currentScope.define(idNode.metadata.value, type, idNode.metadata)) {
                    this.errors.push({ message: `Variable '${idNode.metadata.value}' already declared in this scope.`, line: idNode.line, col: idNode.col });
                }

                if (exprType && !this.checkTypes(type, exprType)) {
                    this.errors.push({ message: `Type mismatch: cannot assign ${exprType} to ${type}.`, line: expr.line, col: expr.col });
                }
                break;
            }

            case 'Assignment': {
                const idNode = node.children[0];
                const expr = node.children[1];
                const symbol = this.currentScope.resolve(idNode.metadata.value);

                if (!symbol) {
                    this.errors.push({ message: `Variable '${idNode.metadata.value}' not declared.`, line: idNode.line, col: idNode.col });
                } else {
                    const exprType = this.visit(expr);
                    if (exprType && !this.checkTypes(symbol.type, exprType)) {
                        this.errors.push({ message: `Type mismatch: cannot assign ${exprType} to ${symbol.type}.`, line: expr.line, col: expr.col });
                    }
                }
                break;
            }

            case 'BinaryExpr': {
                const leftType = this.visit(node.children[0]);
                const rightType = this.visit(node.children[1]);
                const op = node.metadata.value;

                if (['+', '-', '*', '/'].includes(op)) {
                    if (leftType === 'bool' || rightType === 'bool') {
                        this.errors.push({ message: `Arithmetic not allowed on boolean.`, line: node.line, col: node.col });
                        return 'int';
                    }
                    return (leftType === 'float' || rightType === 'float') ? 'float' : 'int';
                } else if (['==', '!=', '<', '>', '<=', '>='].includes(op)) {
                    return 'bool';
                }
                return 'int';
            }

            case 'Literal':
                return node.metadata.type;

            case 'Identifier': {
                const symbol = this.currentScope.resolve(node.metadata.value);
                if (!symbol) {
                    this.errors.push({ message: `Variable '${node.metadata.value}' not declared.`, line: node.line, col: node.col });
                    return 'int'; // Recovery
                }
                return symbol.type;
            }

            case 'IfStmt':
            case 'WhileStmt': {
                const condType = this.visit(node.children[0]);
                if (condType !== 'bool') {
                    this.errors.push({ message: `Condition must be boolean, found ${condType}.`, line: node.children[0].line, col: node.children[0].col });
                }
                this.visit(node.children[1]);
                if (node.children[2]) this.visit(node.children[2]);
                break;
            }

            case 'PrintStmt':
                this.visit(node.children[0]);
                break;
        }
    }

    checkTypes(expected, found) {
        if (expected === found) return true;
        if (expected === 'float' && found === 'int') return true; // Promotion
        return false;
    }
}
