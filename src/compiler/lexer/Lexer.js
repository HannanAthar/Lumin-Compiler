export const TokenType = {
    // Keywords
    INT: 'INT',
    FLOAT: 'FLOAT',
    BOOL: 'BOOL',
    IF: 'IF',
    ELSE: 'ELSE',
    WHILE: 'WHILE',
    PRINT: 'PRINT',
    TRUE: 'TRUE',
    FALSE: 'FALSE',

    // Literals
    IDENTIFIER: 'IDENTIFIER',
    NUMBER_INT: 'NUMBER_INT',
    NUMBER_FLOAT: 'NUMBER_FLOAT',
    STRING: 'STRING',

    // Operators
    PLUS: 'PLUS',
    MINUS: 'MINUS',
    MULTIPLY: 'MULTIPLY',
    DIVIDE: 'DIVIDE',
    ASSIGN: 'ASSIGN',
    EQUAL: 'EQUAL',
    NOT_EQUAL: 'NOT_EQUAL',
    LESS: 'LESS',
    GREATER: 'GREATER',
    LESS_EQUAL: 'LESS_EQUAL',
    GREATER_EQUAL: 'GREATER_EQUAL',

    // Separators
    SEMICOLON: 'SEMICOLON',
    LPAREN: 'LPAREN',
    RPAREN: 'RPAREN',
    LBRACE: 'LBRACE',
    RBRACE: 'RBRACE',
    COMMA: 'COMMA',

    // Special
    EOF: 'EOF',
    ERROR: 'ERROR',
};

const KEYWORDS = {
    'int': TokenType.INT,
    'float': TokenType.FLOAT,
    'bool': TokenType.BOOL,
    'if': TokenType.IF,
    'else': TokenType.ELSE,
    'while': TokenType.WHILE,
    'print': TokenType.PRINT,
    'true': TokenType.TRUE,
    'false': TokenType.FALSE,
};

export class Token {
    constructor(type, lexeme, line, col, start, end) {
        this.type = type;
        this.lexeme = lexeme;
        this.line = line;
        this.col = col;
        this.start = start;
        this.end = end;
    }
}

export class Lexer {
    constructor(source) {
        this.source = source;
        this.pos = 0;
        this.line = 1;
        this.col = 1;
        this.tokens = [];
        this.errors = [];
    }

    tokenize() {
        while (this.pos < this.source.length) {
            if (this.errors.length > 0) break;

            const char = this.source[this.pos];

            if (this.isWhitespace(char)) {
                this.advance();
                continue;
            }

            if (char === '/' && this.peek() === '/') {
                this.skipComment();
                continue;
            }

            if (this.isAlpha(char)) {
                this.tokens.push(this.readIdentifier());
                continue;
            }

            if (this.isDigit(char)) {
                this.tokens.push(this.readNumber());
                continue;
            }

            if (char === '"') {
                this.tokens.push(this.readString());
                continue;
            }

            // Multi-character operators
            if (char === '=' && this.peek() === '=') {
                this.tokens.push(this.makeToken(TokenType.EQUAL, '==', 2));
                continue;
            }
            if (char === '!' && this.peek() === '=') {
                this.tokens.push(this.makeToken(TokenType.NOT_EQUAL, '!=', 2));
                continue;
            }
            if (char === '<' && this.peek() === '=') {
                this.tokens.push(this.makeToken(TokenType.LESS_EQUAL, '<=', 2));
                continue;
            }
            if (char === '>' && this.peek() === '=') {
                this.tokens.push(this.makeToken(TokenType.GREATER_EQUAL, '>=', 2));
                continue;
            }

            // Single-character tokens
            switch (char) {
                case '+': this.tokens.push(this.makeToken(TokenType.PLUS, '+')); break;
                case '-': this.tokens.push(this.makeToken(TokenType.MINUS, '-')); break;
                case '*': this.tokens.push(this.makeToken(TokenType.MULTIPLY, '*')); break;
                case '/': this.tokens.push(this.makeToken(TokenType.DIVIDE, '/')); break;
                case '=': this.tokens.push(this.makeToken(TokenType.ASSIGN, '=')); break;
                case '<': this.tokens.push(this.makeToken(TokenType.LESS, '<')); break;
                case '>': this.tokens.push(this.makeToken(TokenType.GREATER, '>')); break;
                case ';': this.tokens.push(this.makeToken(TokenType.SEMICOLON, ';')); break;
                case '(': this.tokens.push(this.makeToken(TokenType.LPAREN, '(')); break;
                case ')': this.tokens.push(this.makeToken(TokenType.RPAREN, ')')); break;
                case '{': this.tokens.push(this.makeToken(TokenType.LBRACE, '{')); break;
                case '}': this.tokens.push(this.makeToken(TokenType.RBRACE, '}')); break;
                case ',': this.tokens.push(this.makeToken(TokenType.COMMA, ',')); break;
                default: {
                    const errorToken = this.makeToken(TokenType.ERROR, char);
                    this.errors.push({
                        message: `Unexpected character: '${char}'`,
                        line: this.line,
                        col: this.col - 1,
                        pos: this.pos - 1
                    });
                    this.tokens.push(errorToken);
                }
            }

            // Error check moved to top of loop
        }

        this.tokens.push(new Token(TokenType.EOF, '', this.line, this.col, this.pos, this.pos));
        return { tokens: this.tokens, errors: this.errors };
    }

    makeToken(type, lexeme, length = 1) {
        const token = new Token(type, lexeme, this.line, this.col, this.pos, this.pos + length);
        for (let i = 0; i < length; i++) this.advance();
        return token;
    }

    readIdentifier() {
        const startPos = this.pos;
        const startCol = this.col;
        let lexeme = '';
        while (this.pos < this.source.length && this.isAlphaNumeric(this.source[this.pos])) {
            lexeme += this.source[this.pos];
            this.advance();
        }
        const type = KEYWORDS[lexeme] || TokenType.IDENTIFIER;
        return new Token(type, lexeme, this.line, startCol, startPos, this.pos);
    }

    readNumber() {
        const startPos = this.pos;
        const startCol = this.col;
        let lexeme = '';
        let isFloat = false;

        while (this.pos < this.source.length && this.isDigit(this.source[this.pos])) {
            lexeme += this.source[this.pos];
            this.advance();
        }

        if (this.pos < this.source.length && this.source[this.pos] === '.' && this.isDigit(this.peek())) {
            isFloat = true;
            lexeme += '.';
            this.advance();
            while (this.pos < this.source.length && this.isDigit(this.source[this.pos])) {
                lexeme += this.source[this.pos];
                this.advance();
            }
        }

        return new Token(
            isFloat ? TokenType.NUMBER_FLOAT : TokenType.NUMBER_INT,
            lexeme,
            this.line,
            startCol,
            startPos,
            this.pos
        );
    }

    readString() {
        const startPos = this.pos;
        const startCol = this.col;
        this.advance(); // Skip opening quote
        let lexeme = '';
        while (this.pos < this.source.length && this.source[this.pos] !== '"' && this.source[this.pos] !== '\n') {
            lexeme += this.source[this.pos];
            this.advance();
        }

        if (this.isAtEnd() || this.source[this.pos] === '\n') {
            this.errors.push({
                message: "Unterminated string literal",
                line: this.line,
                col: this.col,
                pos: this.pos
            });
            return new Token(TokenType.ERROR, lexeme, this.line, startCol, startPos, this.pos);
        }

        this.advance(); // Skip closing quote
        return new Token(TokenType.STRING, lexeme, this.line, startCol, startPos, this.pos);
    }

    isAtEnd() {
        return this.pos >= this.source.length;
    }

    skipComment() {
        while (this.pos < this.source.length && this.source[this.pos] !== '\n') {
            this.advance();
        }
    }

    advance() {
        const char = this.source[this.pos];
        if (char === '\n') {
            this.line++;
            this.col = 1;
        } else {
            this.col++;
        }
        this.pos++;
    }

    peek() {
        return this.source[this.pos + 1] || null;
    }

    isWhitespace(char) {
        return char === ' ' || char === '\t' || char === '\r' || char === '\n';
    }

    isAlpha(char) {
        return (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z') || char === '_';
    }

    isDigit(char) {
        return char >= '0' && char <= '9';
    }

    isAlphaNumeric(char) {
        return this.isAlpha(char) || this.isDigit(char);
    }
}
