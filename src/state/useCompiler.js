import { useState, useCallback, useEffect } from 'react';
import { Lexer } from '../compiler/lexer/Lexer';
import { RecursiveDescentParser } from '../compiler/parsers/RecursiveDescentParser';
import { LL1Parser } from '../compiler/parsers/LL1Parser';
import { LR0Parser } from '../compiler/parsers/LR0Parser';
import { CLR1Parser } from '../compiler/parsers/CLR1Parser';
import { SemanticAnalyzer } from '../compiler/semantic/SemanticAnalyzer';
import { IRGenerator } from '../compiler/ir/IRGenerator';
import { IROptimizer } from '../compiler/optimizer/IROptimizer';
import { BytecodeGenerator } from '../compiler/codegen/BytecodeGenerator';

export const useCompiler = (initialCode) => {
    const [code, setCode] = useState(initialCode);
    const [parserType, setParserType] = useState('Recursive Descent');
    const [outputs, setOutputs] = useState({
        tokens: [],
        lexerErrors: [],
        ast: null,
        parserErrors: [],
        parserTrace: [],
        symbols: [],
        semanticErrors: [],
        ir: [],
        optimizedIr: [],
        bytecode: [],
    });

    const compile = useCallback(() => {
        // Phase 1: Lexical
        const lexer = new Lexer(code);
        const { tokens, errors: lexerErrors } = lexer.tokenize();

        // Phase 2: Syntax
        let parser;
        let ast = null;
        let parserErrors = [];
        let parserTrace = [];

        try {
            if (parserType === 'Recursive Descent') {
                parser = new RecursiveDescentParser(tokens);
            } else if (parserType === 'LL(1)') {
                parser = new LL1Parser(tokens);
            } else if (parserType === 'LR(0)') {
                parser = new LR0Parser(tokens);
            } else if (parserType === 'CLR(1)') {
                parser = new CLR1Parser(tokens);
            } else {
                parser = new RecursiveDescentParser(tokens);
            }

            ast = parser.parse();
            parserErrors = parser.errors || [];
            parserTrace = parser.trace || [];
        } catch (e) {
            parserErrors = [{ message: e.message, line: 1, col: 1 }];
        }

        let symbols = [];
        let semanticErrors = [];
        let ir = [];
        let optimizedIr = [];
        let bytecode = [];

        // Phase 3: Semantic
        const semantic = new SemanticAnalyzer(ast);
        const semResult = semantic.analyze();
        symbols = semResult?.symbols || [];
        semanticErrors = semResult?.errors || [];

        if (ast) {
            // Phase 4: IR
            const irGen = new IRGenerator(ast);
            ir = irGen.generate();

            // Phase 5: Optimization
            try {
                const optimizer = new IROptimizer(ir);
                optimizedIr = optimizer.optimize();
            } catch (e) {
                console.error("Optimization Error:", e);
                // Fallback to unoptimized IR or handle error
                optimizedIr = [{ op: ';', arg1: 'Error during optimization: ' + e.message, result: null }];
            }

            // Phase 6: Code Gen
            const bcGen = new BytecodeGenerator(optimizedIr);
            bytecode = bcGen.generate();
        }

        setOutputs({
            tokens,
            lexerErrors,
            ast,
            parserErrors,
            parserTrace,
            symbols,
            semanticErrors,
            ir,
            optimizedIr,
            bytecode,
        });
    }, [code, parserType]);

    useEffect(() => {
        const timer = setTimeout(() => compile(), 300);
        return () => clearTimeout(timer);
    }, [compile]);

    return { code, setCode, parserType, setParserType, outputs, compile };
};
