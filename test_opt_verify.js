
import { IROptimizer } from './src/compiler/optimizer/IROptimizer.js';

// Case 1: No side effects
const ir1 = [
    { op: '=', arg1: 2, arg2: null, result: 'a' },
    { op: '=', arg1: 3, arg2: null, result: 'b' },
    { op: '+', arg1: 'a', arg2: 'b', result: 'c' },
    { op: '=', arg1: 'c', arg2: null, result: 'd' }
];

console.log("--- Case 1: No side effects ---");
const opt1 = new IROptimizer(ir1);
const res1 = opt1.optimize();
console.log("Instructions remaining:", res1.length);
console.log(JSON.stringify(res1, null, 2));


// Case 2: With Print
const ir2 = [
    { op: '=', arg1: 2, arg2: null, result: 'a' },
    { op: '=', arg1: 3, arg2: null, result: 'b' },
    { op: '+', arg1: 'a', arg2: 'b', result: 'c' },
    { op: '=', arg1: 'c', arg2: null, result: 'd' },
    { op: 'PRINT', arg1: 'd', arg2: null, result: null }
];

console.log("\n--- Case 2: With Print ---");
const opt2 = new IROptimizer(ir2);
const res2 = opt2.optimize();
console.log("Instructions remaining:", res2.length);
console.log(JSON.stringify(res2, null, 2));
