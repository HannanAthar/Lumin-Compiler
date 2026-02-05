import { TokenType } from '../lexer/Lexer';
import { ASTNodeKind, createNode } from '../grammar/AST';

export class RecursiveDescentParser {
    constructor(tokens) {
        this.tokens = tokens;
        this.pos = 0;
        this.errors = [];
        this.trace = [];
    }

    parse() {
        this.addTrace('Starting parse', 'Program');
        try {
            const statements = this.parseStatementList();
            const eof = this.peek();
            
            // Return AST even if there were errors, as long as we have some statements
            return createNode(ASTNodeKind.PROGRAM, statements, {
                start: this.tokens[0].start,
                end: eof.end || this.tokens[this.tokens.length-1].end
            });
        } catch (e) {
            if (this.errors.length === 0) {
                this.errors.push({ message: e.message || 'Unknown parse error', line: this.peek().line, col: this.peek().col });
            }
            // Attempt to return a partial AST if possible, or null only if total failure
            return null;
        }
    }

    addTrace(action, rule) {
        this.trace.push({ action, rule, token: this.peek().lexeme || '' });
    }

    parseStatementList() {
        const statements = [];
        while (!this.isAtEnd() && this.peek().type !== TokenType.RBRACE) {
            try {
                const stmt = this.parseStatement();
                if (stmt) statements.push(stmt);
            } catch {
                // If parseStatement throws (e.g. unexpected token), we synchronize to next statement
                this.synchronize();
            }
        }
        return statements;
    }

    parseStatement() {
        this.addTrace('Parsing statement', 'Statement');
        const token = this.peek();

        if ([TokenType.INT, TokenType.FLOAT, TokenType.BOOL].includes(token.type)) {
            return this.parseVarDecl();
        }
        if (token.type === TokenType.IDENTIFIER) {
            return this.parseAssignment();
        }
        if (token.type === TokenType.IF) {
            return this.parseIfStmt();
        }
        if (token.type === TokenType.WHILE) {
            return this.parseWhileStmt();
        }
        if (token.type === TokenType.PRINT) {
            return this.parsePrintStmt();
        }
        if (token.type === TokenType.LBRACE) {
            return this.parseBlock();
        }

        throw this.error(token, "Expected statement.");
    }

    parseVarDecl() {
        const startToken = this.peek();
        const start = startToken.start;
        const typeToken = this.advance();
        const typeNode = createNode(ASTNodeKind.TYPE, [], { value: typeToken.lexeme, start: typeToken.start, end: typeToken.end, line: typeToken.line, col: typeToken.col });
        const id = this.consume(TokenType.IDENTIFIER, "Expected variable name.");
        this.consume(TokenType.ASSIGN, "Expected '=' after variable name.");
        const expr = this.parseExpression();
        const endToken = this.consume(TokenType.SEMICOLON, "Expected ';' after variable declaration.");

        return createNode(ASTNodeKind.VAR_DECL, [typeNode, createNode(ASTNodeKind.IDENTIFIER, [], { value: id.lexeme, start: id.start, end: id.end, line: id.line, col: id.col }), expr], { start, end: endToken.end, line: startToken.line, col: startToken.col });
    }

    parseAssignment() {
        const id = this.consume(TokenType.IDENTIFIER, "Expected variable name.");
        const start = id.start;
        this.consume(TokenType.ASSIGN, "Expected '=' after variable name.");
        const expr = this.parseExpression();
        const endToken = this.consume(TokenType.SEMICOLON, "Expected ';' after assignment.");

        return createNode(ASTNodeKind.ASSIGNMENT, [createNode(ASTNodeKind.IDENTIFIER, [], { value: id.lexeme, start: id.start, end: id.end, line: id.line, col: id.col }), expr], { start, end: endToken.end, line: id.line, col: id.col });
    }

    parseIfStmt() {
        const startToken = this.consume(TokenType.IF, "Expected 'if'.");
        this.consume(TokenType.LPAREN, "Expected '(' after 'if'.");
        const condition = this.parseExpression();
        this.consume(TokenType.RPAREN, "Expected ')' after condition.");
        const thenBranch = this.parseStatement();
        let elseBranch = null;
        if (this.match(TokenType.ELSE)) {
            elseBranch = this.parseStatement();
        }

        const children = [condition, thenBranch];
        if (elseBranch) children.push(elseBranch);

        return createNode(ASTNodeKind.IF_STMT, children, { start: startToken.start, end: (elseBranch || thenBranch).end, line: startToken.line, col: startToken.col });
    }

    parseWhileStmt() {
        const startToken = this.consume(TokenType.WHILE, "Expected 'while'.");
        this.consume(TokenType.LPAREN, "Expected '(' after 'while'.");
        const condition = this.parseExpression();
        this.consume(TokenType.RPAREN, "Expected ')' after condition.");
        const body = this.parseStatement();

        return createNode(ASTNodeKind.WHILE_STMT, [condition, body], { start: startToken.start, end: body.end, line: startToken.line, col: startToken.col });
    }

    parsePrintStmt() {
        const startToken = this.consume(TokenType.PRINT, "Expected 'print'.");
        this.consume(TokenType.LPAREN, "Expected '(' after 'print'.");
        const expr = this.parseExpression();
        this.consume(TokenType.RPAREN, "Expected ')' after expression.");
        const endToken = this.consume(TokenType.SEMICOLON, "Expected ';' after print statement.");

        return createNode(ASTNodeKind.PRINT_STMT, [expr], { start: startToken.start, end: endToken.end, line: startToken.line, col: startToken.col });
    }

    parseBlock() {
        const startToken = this.consume(TokenType.LBRACE, "Expected '{'.");
        const statements = this.parseStatementList();
        const endToken = this.consume(TokenType.RBRACE, "Expected '}' after block.");

        return createNode(ASTNodeKind.BLOCK, statements, { start: startToken.start, end: endToken.end, line: startToken.line, col: startToken.col });
    }

    parseExpression() {
        return this.parseEquality();
    }

    parseEquality() {
        let expr = this.parseRelational();
        while (this.match(TokenType.EQUAL, TokenType.NOT_EQUAL)) {
            const operator = this.peek(-1);
            const right = this.parseMultiplicative();
            expr = createNode(ASTNodeKind.BINARY_EXPR, [expr, right], { value: operator.lexeme, start: expr.start, end: right.end, line: operator.line, col: operator.col });
        }
        return expr;
    }

    parseRelational() {
        let expr = this.parseAdditive();
        while (this.match(TokenType.LESS, TokenType.GREATER, TokenType.LESS_EQUAL, TokenType.GREATER_EQUAL)) {
            const operator = this.peek(-1);
            const right = this.parseAdditive();
            expr = createNode(ASTNodeKind.BINARY_EXPR, [expr, right], { value: operator.lexeme, start: expr.start, end: right.end, line: operator.line, col: operator.col });
        }
        return expr;
    }

    parseAdditive() {
        let expr = this.parseMultiplicative();
        while (this.match(TokenType.PLUS, TokenType.MINUS)) {
            const operator = this.peek(-1);
            const right = this.parseMultiplicative();
            expr = createNode(ASTNodeKind.BINARY_EXPR, [expr, right], { value: operator.lexeme, start: expr.start, end: right.end, line: operator.line, col: operator.col });
        }
        return expr;
    }

    parseMultiplicative() {
        let expr = this.parsePrimary();
        while (this.match(TokenType.MULTIPLY, TokenType.DIVIDE)) {
            const operator = this.peek(-1);
            const right = this.parsePrimary();
            expr = createNode(ASTNodeKind.BINARY_EXPR, [expr, right], { value: operator.lexeme, start: expr.start, end: right.end, line: operator.line, col: operator.col });
        }
        return expr;
    }

    parsePrimary() {
        if (this.match(TokenType.FALSE)) return createNode(ASTNodeKind.LITERAL, [], { value: false, type: 'bool', start: this.peek(-1).start, end: this.peek(-1).end, line: this.peek(-1).line, col: this.peek(-1).col });
        if (this.match(TokenType.TRUE)) return createNode(ASTNodeKind.LITERAL, [], { value: true, type: 'bool', start: this.peek(-1).start, end: this.peek(-1).end, line: this.peek(-1).line, col: this.peek(-1).col });

        if (this.match(TokenType.NUMBER_INT)) return createNode(ASTNodeKind.LITERAL, [], { value: parseInt(this.peek(-1).lexeme), type: 'int', start: this.peek(-1).start, end: this.peek(-1).end, line: this.peek(-1).line, col: this.peek(-1).col });
        if (this.match(TokenType.NUMBER_FLOAT)) return createNode(ASTNodeKind.LITERAL, [], { value: parseFloat(this.peek(-1).lexeme), type: 'float', start: this.peek(-1).start, end: this.peek(-1).end, line: this.peek(-1).line, col: this.peek(-1).col });

        if (this.match(TokenType.IDENTIFIER)) return createNode(ASTNodeKind.IDENTIFIER, [], { value: this.peek(-1).lexeme, start: this.peek(-1).start, end: this.peek(-1).end, line: this.peek(-1).line, col: this.peek(-1).col });

        if (this.match(TokenType.LPAREN)) {
            const expr = this.parseExpression();
            this.consume(TokenType.RPAREN, "Expected ')' after expression.");
            return expr;
        }

        throw this.error(this.peek(), "Expected expression.");
    }

    // Helper methods
    match(...types) {
        for (const type of types) {
            if (this.check(type)) {
                this.advance();
                return true;
            }
        }
        return false;
    }

    consume(type, message) {
        if (this.check(type)) return this.advance();
        const token = this.peek();
        this.error(token, message);
        throw new Error(message); // Throw to trigger synchronization in parseStatementList
    }

    check(type) {
        if (this.isAtEnd()) return false;
        return this.peek().type === type;
    }

    advance() {
        if (!this.isAtEnd()) this.pos++;
        return this.peek(-1);
    }

    isAtEnd() {
        return this.peek().type === TokenType.EOF;
    }

    peek(offset = 0) {
        return this.tokens[this.pos + offset];
    }

    error(token, message) {
        const err = { message, line: token.line, col: token.col };
        this.errors.push(err);
        return err;
    }

    synchronize() {
        this.advance();
        while (!this.isAtEnd()) {
            if (this.peek(-1).type === TokenType.SEMICOLON) return;
            switch (this.peek().type) {
                case TokenType.INT:
                case TokenType.FLOAT:
                case TokenType.BOOL:
                case TokenType.IF:
                case TokenType.WHILE:
                case TokenType.PRINT:
                case TokenType.RBRACE:
                    return;
            }
            this.advance();
        }
    }
}
