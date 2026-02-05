export const ASTNodeKind = {
    PROGRAM: 'Program',
    VAR_DECL: 'VarDecl',
    ASSIGNMENT: 'Assignment',
    IF_STMT: 'IfStmt',
    WHILE_STMT: 'WhileStmt',
    PRINT_STMT: 'PrintStmt',
    BLOCK: 'Block',
    BINARY_EXPR: 'BinaryExpr',
    UNARY_EXPR: 'UnaryExpr',
    LITERAL: 'Literal',
    IDENTIFIER: 'Identifier',
    TYPE: 'Type',
};

export class ASTNode {
    constructor(kind, children = [], metadata = {}) {
        this.kind = kind;
        this.children = children;
        this.metadata = metadata; // lexeme, value, type, start, end
        this.id = Math.random().toString(36).substr(2, 9);
        this.collapsed = false;
    }

    get start() { return this.metadata.start; }
    get end() { return this.metadata.end; }
    get value() { return this.metadata.value; }
    get line() { return this.metadata.line; }
    get col() { return this.metadata.col; }
}

export const createNode = (kind, children, metadata) => new ASTNode(kind, children, metadata);
