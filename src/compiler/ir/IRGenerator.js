export class IRGenerator {
    constructor(ast) {
        this.ast = ast;
        this.instructions = [];
        this.tempCount = 0;
        this.labelCount = 0;
    }

    generate() {
        if (!this.ast) return [];
        this.visit(this.ast);
        return this.instructions;
    }

    newTemp() {
        return `t${this.tempCount++}`;
    }

    newLabel() {
        return `L${this.labelCount++}`;
    }

    emit(op, arg1, arg2, result) {
        this.instructions.push({ op, arg1, arg2, result });
    }

    visit(node) {
        if (!node) return null;

        switch (node.kind) {
            case 'Program':
            case 'Block':
                node.children.forEach(c => this.visit(c));
                break;

            case 'VarDecl': {
                const id = node.children[1].metadata.value;
                const rhs = this.visit(node.children[2]);
                this.emit('=', rhs, null, id);
                break;
            }

            case 'Assignment': {
                const id = node.children[0].metadata.value;
                const rhs = this.visit(node.children[1]);
                this.emit('=', rhs, null, id);
                break;
            }

            case 'BinaryExpr': {
                const left = this.visit(node.children[0]);
                const right = this.visit(node.children[1]);
                const temp = this.newTemp();
                this.emit(node.metadata.value, left, right, temp);
                return temp;
            }

            case 'Literal':
                return node.metadata.value;

            case 'Identifier':
                return node.metadata.value;

            case 'IfStmt': {
                const cond = this.visit(node.children[0]);
                const falseLabel = this.newLabel();
                const endLabel = this.newLabel();

                this.emit('IF_FALSE', cond, null, falseLabel);
                this.visit(node.children[1]);
                this.emit('GOTO', null, null, endLabel);
                this.emit('LABEL', null, null, falseLabel);
                if (node.children[2]) this.visit(node.children[2]);
                this.emit('LABEL', null, null, endLabel);
                break;
            }

            case 'WhileStmt': {
                const startLabel = this.newLabel();
                const endLabel = this.newLabel();

                this.emit('LABEL', null, null, startLabel);
                const cond = this.visit(node.children[0]);
                this.emit('IF_FALSE', cond, null, endLabel);
                this.visit(node.children[1]);
                this.emit('GOTO', null, null, startLabel);
                this.emit('LABEL', null, null, endLabel);
                break;
            }

            case 'PrintStmt': {
                const val = this.visit(node.children[0]);
                this.emit('PRINT', val, null, null);
                break;
            }
        }
    }

    format(instructions = this.instructions) {
        return instructions.map(inst => {
            switch (inst.op) {
                case '=': return `${inst.result} = ${inst.arg1}`;
                case 'LABEL': return `${inst.result}:`;
                case 'GOTO': return `goto ${inst.result}`;
                case 'IF_FALSE': return `if false ${inst.arg1} goto ${inst.result}`;
                case 'PRINT': return `print ${inst.arg1}`;
                default: return `${inst.result} = ${inst.arg1} ${inst.op} ${inst.arg2}`;
            }
        }).join('\n');
    }
}