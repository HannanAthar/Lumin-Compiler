import React, { useState } from "react";
import { useCompiler } from "./state/useCompiler";
import { Editor } from "./components/ui/Editor";
import { ParseTreeGraph } from "./components/visualizer/ParseTreeGraph";
import { DataTable } from "./components/ui/DataTable";
import {
  Code as CodeIcon,
  Layers,
  Settings,
  Zap,
  BookOpen,
  AlertCircle,
  GitBranch,
} from "lucide-react";
import { IRGenerator } from "./compiler/ir/IRGenerator";

const EXAMPLES = [
  {
    name: "Declaration & Expression",
    code: "// Declare variables\nint x = 5;\nfloat y = 10.5;\nfloat result = (x + y) * 2;\nprint(result);",
  },
  {
    name: "If/Else Control Flow",
    code: "int x = 15;\nif (x > 10) {\n  print(1);\n} else {\n  print(0);\n}\n\n// Inline block\nif (x == 15) print(15);",
  },
  {
    name: "Code Optimization",
    code: "int a = 2;\nint b = 3;\nint c = a + b * 4;\nint d = c + 0;\nprint(d);",
  },
  {
    name: "Type Checking Error",
    code: "int x = 10;\nbool ok = true;\n// This will cause a semantic error\nint error = x + ok;",
  },
];

const App = () => {
  const { code, setCode, parserType, setParserType, outputs } = useCompiler(
    EXAMPLES[0].code,
  );
  const [activeTab, setActiveTab] = useState("Lexer");
  const [selectedNode, setSelectedNode] = useState(null);

  const irGen = new IRGenerator(); // For formatting


  const tokenColumns = [
    {
      header: "Type",
      key: "type",
      render: (t) => <span className="text-primary">{t.type}</span>,
    },
    { header: "Lexeme", key: "lexeme" },
    { header: "Line", key: "line" },
  ];

  const symbolColumns = [
    { header: "Name", key: "name" },
    {
      header: "Type",
      render: (s) => <span className="text-blue-500">{s.type}</span>,
    },
    { header: "Scope", key: "scope" },
  ];

  return (
    <div className="flex flex-col min-h-screen transition-colors duration-300 bg-background text-foreground">
      {/* Header */}
      <header className="flex sticky top-0 z-50 justify-between items-center px-6 h-14 border-b glass">
        <div className="flex gap-3 items-center">
          <div className="flex justify-center items-center w-8 h-8 to-purple-600 rounded-lg shadow-lg bg-linear-to-br from-primary shadow-primary/20">
            <Zap className="text-white fill-white" size={18} />
          </div>
          <h1 className="text-lg font-bold tracking-tight">Lumin Compiler</h1>
        </div>

        <div className="flex gap-4 items-center">
          <div className="flex items-center px-1 py-1 rounded-full bg-muted">
            {["Lexer", "Parser", "Semantic", "IR", "CodeGen"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 text-xs font-medium rounded-full transition-all ${activeTab === tab ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex overflow-hidden flex-1 gap-4 p-4">
        {/* Left Sidebar: Settings & Examples */}
        <aside className="flex overflow-y-auto flex-col gap-4 w-64">
          <div className="flex flex-col gap-4 p-4 rounded-xl border bg-card">
            <div className="flex gap-2 items-center mb-2 text-sm font-semibold">
              <BookOpen size={16} /> Examples
            </div>
            <div className="flex flex-col gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.name}
                  onClick={() => setCode(ex.code)}
                  className="px-3 py-2 text-xs rounded-lg border border-transparent transition-colors text-start hover:bg-muted hover:border-border"
                >
                  {ex.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4 p-4 rounded-xl border bg-card">
            <div className="flex gap-2 items-center mb-2 text-sm font-semibold">
              <Settings size={16} /> Parser Strategy
            </div>
            <select
              value={parserType}
              onChange={(e) => setParserType(e.target.value)}
              className="p-2 text-xs rounded-lg border-none outline-none bg-muted focus:ring-1 ring-primary"
            >
              <option>Recursive Descent</option>
              <option>LL(1)</option>
              <option>LR(0)</option>
              <option>CLR(1)</option>
            </select>
          </div>
        </aside>

        {/* Content Area */}
        <div className="flex overflow-hidden flex-col flex-1 gap-4">
          {/* Top Row: Editor & Phase Output */}
          <div className="flex gap-4 min-h-0 flex-2">
            {/* Editor Section */}
            <div className="flex flex-col flex-1 gap-2">
              <div className="flex justify-between items-center px-2">
                <span className="flex gap-2 items-center text-xs font-bold uppercase text-muted-foreground">
                  <CodeIcon size={14} /> Source Code
                </span>
              </div>
              <Editor
                value={code}
                onChange={setCode}
                highlightRange={selectedNode}
              />
            </div>

            {/* Output Section */}
            <div className="flex overflow-hidden flex-col flex-1 gap-2">
              <div className="flex justify-between items-center px-2">
                <span className="flex gap-2 items-center text-xs font-bold uppercase text-muted-foreground">
                  <Layers size={14} /> {activeTab} View
                </span>
              </div>
              <div className="overflow-hidden relative flex-1 rounded-xl border bg-card">
                {activeTab === "Lexer" && (
                  <div className="flex flex-col p-4 h-full animate-in fade-in slide-in-from-bottom-2">
                    <DataTable
                      columns={tokenColumns}
                      data={outputs.tokens.filter((t) => t.type !== "EOF")}
                      onRowClick={(t) =>
                        setSelectedNode({ line: t.line, col: t.col })
                      }
                    />
                    <div className="mt-4 pt-4 border-t border-border/50 flex items-center gap-6 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em] shrink-0">
                      <div className="flex gap-2 items-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        Total Tokens:{" "}
                        <span className="text-foreground">
                          {
                            outputs.tokens.filter((t) => t.type !== "EOF")
                              .length
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === "Parser" && (
                  <div className="flex overflow-auto flex-col p-4 h-full animate-in fade-in slide-in-from-bottom-2">
                    <h4 className="mb-2 text-xs font-bold text-muted-foreground">
                      PARSER TRACE
                    </h4>
                    <div className="space-y-1">
                      {outputs.parserTrace.slice(-100).map((t, i) => (
                        <div
                          key={i}
                          className="text-[10px] font-mono p-1 border-l-2 border-primary/30 bg-muted/30"
                        >
                          {t.action} | {t.rule} | {t.token}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {activeTab === "Semantic" && (
                  <div className="flex flex-col p-4 h-full animate-in fade-in slide-in-from-bottom-2">
                    <DataTable columns={symbolColumns} data={outputs.symbols} />
                  </div>
                )}
                {activeTab === "IR" && (
                  <div className="flex gap-4 p-4 h-full animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex flex-col flex-1">
                      <span className="text-[10px] text-muted-foreground mb-1">
                        Generated TAC
                      </span>
                      <pre className="overflow-auto flex-1 p-3 font-mono text-xs rounded-lg bg-muted/30">
                        {irGen.format(outputs.ir)}
                      </pre>
                    </div>
                    <div className="flex flex-col flex-1">
                      <span className="text-[10px] text-primary mb-1 font-bold">
                        Optimized TAC
                      </span>
                      <pre className="overflow-auto flex-1 p-3 font-mono text-xs italic rounded-lg border bg-primary/5 border-primary/20">
                        {outputs.optimizedIr.length > 0 ? irGen.format(outputs.optimizedIr) : <span className="block mt-10 text-center opacity-50 text-muted-foreground">All code optimized away (Dead Code)</span>}
                      </pre>
                    </div>
                  </div>
                )}
                {activeTab === "CodeGen" && (
                  <div className="flex overflow-auto flex-col p-4 h-full animate-in fade-in slide-in-from-bottom-2">
                    <div className="grid grid-cols-2 gap-2">
                      {outputs.bytecode.map((b, i) => (
                        <div
                          key={i}
                          className="px-3 py-1 bg-muted/40 rounded border flex justify-between font-mono text-[10px]"
                        >
                          <span className="underline text-muted-foreground decoration-primary/30">
                            {i}
                          </span>
                          <span>
                            {b.op} {b.arg !== null ? b.arg : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Row: AST Visualization & Console */}
          <div className="flex-[1.5] flex gap-4 min-h-0">
            <div className="flex flex-col flex-1 gap-2">
              <div className="flex justify-between items-center px-2">
                <span className="flex gap-2 items-center text-xs font-bold uppercase text-muted-foreground">
                  <GitBranch size={14} /> Parse Tree
                </span>
              </div>
              <div className="overflow-hidden relative flex-1 rounded-xl border bg-card">
                <ParseTreeGraph
                  ast={outputs.ast}
                  onSelect={setSelectedNode}
                  selectedId={selectedNode?.id}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Error Overlay */}
      {(outputs.lexerErrors.length > 0 ||
        outputs.parserErrors.length > 0 ||
        outputs.semanticErrors.length > 0) && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 flex gap-4 max-w-[95vw] px-4 z-100 items-end pointer-events-none">
          {outputs.lexerErrors.length > 0 && (
            <div className="w-[300px] max-h-60 overflow-y-auto bg-orange-600/90 backdrop-blur-md text-white border border-white/20 rounded-2xl p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4 pointer-events-auto">
              <div className="flex gap-2 items-center pb-2 mb-2 text-sm font-bold border-b border-white/20">
                <AlertCircle size={16} /> Lexical Errors
              </div>
              <div className="space-y-1">
                {outputs.lexerErrors.map((err, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-2 text-xs rounded cursor-pointer bg-black/20 group hover:bg-black/30"
                    onClick={() => setSelectedNode(err)}
                  >
                    <span>{err.message}</span>
                    <span className="font-mono text-[10px] opacity-70">
                      L:{err.line}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {outputs.parserErrors.length > 0 && (
            <div className="w-[300px] max-h-60 overflow-y-auto bg-red-600/90 backdrop-blur-md text-white border border-white/20 rounded-2xl p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4 pointer-events-auto">
              <div className="flex gap-2 items-center pb-2 mb-2 text-sm font-bold border-b border-white/20">
                <AlertCircle size={16} /> Syntax Errors
              </div>
              <div className="space-y-1">
                {outputs.parserErrors.map((err, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-2 text-xs rounded cursor-pointer bg-black/20 group hover:bg-black/30"
                    onClick={() => setSelectedNode(err)}
                  >
                    <span>{err.message}</span>
                    <span className="font-mono text-[10px] opacity-70">
                      L:{err.line}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {outputs.semanticErrors.length > 0 && (
            <div className="w-[300px] max-h-60 overflow-y-auto bg-purple-600/90 backdrop-blur-md text-white border border-white/20 rounded-2xl p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4 pointer-events-auto">
              <div className="flex gap-2 items-center pb-2 mb-2 text-sm font-bold border-b border-white/20">
                <AlertCircle size={16} /> Semantic Errors
              </div>
              <div className="space-y-1">
                {outputs.semanticErrors.map((err, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-2 text-xs rounded cursor-pointer bg-black/20 group hover:bg-black/30"
                    onClick={() => setSelectedNode(err)}
                  >
                    <span>{err.message}</span>
                    <span className="font-mono text-[10px] opacity-70">
                      L:{err.line}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default App;
