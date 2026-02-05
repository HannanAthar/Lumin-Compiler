export class BytecodeGenerator {
    constructor(ir) {
        this.ir = ir;
        this.bytecode = [];
        this.registerMap = new Map();
        this.regCount = 0;
    }

    getReg(val) {
        if (!isNaN(val)) return `#${val}`; // Immediate value
        if (!this.registerMap.has(val)) {
            this.registerMap.set(val, `R${this.regCount++}`);
        }
        return this.registerMap.get(val);
    }

    generate() {
        this.ir.forEach(inst => {
            if (inst.op === 'LABEL') {
                this.bytecode.push({ op: `${inst.result}:`, arg: '' });
                return;
            }

            switch (inst.op) {
                case '=': {
                    const src = this.getReg(inst.arg1);
                    const dest = this.getReg(inst.result);
                    this.bytecode.push({ op: 'MOV', arg: `${dest}, ${src}` });
                    break;
                }
                case '+':
                case '-':
                case '*':
                case '/': {
                    const src1 = this.getReg(inst.arg1);
                    const src2 = this.getReg(inst.arg2);
                    const dest = this.getReg(inst.result);
                    const opcode = inst.op === '+' ? 'ADD' : inst.op === '-' ? 'SUB' : inst.op === '*' ? 'MUL' : 'DIV';
                    this.bytecode.push({ op: opcode, arg: `${dest}, ${src1}, ${src2}` });
                    break;
                }
                case '==':
                case '!=':
                case '<':
                case '>':
                case '<=':
                case '>=': {
                    const src1 = this.getReg(inst.arg1);
                    const src2 = this.getReg(inst.arg2);
                    const dest = this.getReg(inst.result);
                    // CMP dest, src1, src2 (stores result 0 or 1 in dest)
                    this.bytecode.push({ op: 'CMP', arg: `${dest}, ${src1}, ${src2}` }); 
                    break;
                }
                case 'GOTO':
                    this.bytecode.push({ op: 'JMP', arg: inst.result });
                    break;
                case 'IF_FALSE': {
                    const cond = this.getReg(inst.arg1);
                    this.bytecode.push({ op: 'JZ', arg: `${cond}, ${inst.result}` });
                    break;
                }
                case 'PRINT': {
                    const val = this.getReg(inst.arg1);
                    this.bytecode.push({ op: 'PRINT', arg: val });
                    break;
                }
                default:
                     this.bytecode.push({ op: inst.op, arg: `${inst.result || ''} ${inst.arg1 || ''} ${inst.arg2 || ''}`.trim() });
            }
        });

        this.bytecode.push({ op: 'HALT', arg: '' });
        this.bytecode.push({ op: ';', arg: `Registers used: ${this.regCount}` });

        return this.bytecode;
    }
}
