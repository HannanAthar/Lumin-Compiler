# Compiler Studio 🚀

Interactive Compiler Visualizer for a MiniLang (C-like) Language.

## Features
- **Phase 1: Lexical Analysis**: Detailed token table with code range highlighting.
- **Phase 2: Syntax Analysis**: Choice of 4 parsing strategies (Recursive Descent, LL(1), LR(1), CLR(1)) with AST generation and trace.
- **Phase 3: Semantic Analysis**: Scope-aware symbol table, type checking (int/float/bool), and error detection.
- **Phase 4 & 5: IR & Optimization**: 3-Address Code generation with constant folding and dead code elimination.
- **Phase 6: Code Gen**: Stack-based bytecode generation and virtual machine execution.
- **Visualizer**: Interactive AST views (Tree & SVG Graph).

## Tech Stack
- React (JSX) + Vite
- Tailwind CSS
- Framer Motion
- Lucide Icons

## MiniLang Summary
### Types
- `int`, `float`, `bool`
### Control Flow
- `if (condition) { body } else { body }`
- `while (condition) { body }`
### Expressions
- Arithmetic: `+`, `-`, `*`, `/` (with precedence)
- Comparison: `<`, `>`, `<=`, `>=`, `==`, `!=`
### Statements
- Variable Declaration: `int x = 10;`
- Assignment: `x = x + 5;`
- Output: `print(result);`

## How to Run
1. `npm install`
2. `npm run dev`

## Limitations
- LR(1) and CLR(1) are implemented as a structural demonstration (full canonical table construction logic is simplified for performance in the browser environment).
- Recursive Descent and LL(1) are fully functional with the provided grammar.
