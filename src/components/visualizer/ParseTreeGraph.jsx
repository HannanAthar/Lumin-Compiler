import React, { useRef, useEffect, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

// Node color scheme by type
const NODE_COLORS = {
    Program: { bg: '#22c55e', text: '#fff' },
    Block: { bg: '#3b82f6', text: '#fff' },
    VarDecl: { bg: '#a855f7', text: '#fff' },
    Assignment: { bg: '#8b5cf6', text: '#fff' },
    IfStmt: { bg: '#f97316', text: '#fff' },
    WhileStmt: { bg: '#eab308', text: '#000' },
    PrintStmt: { bg: '#ec4899', text: '#fff' },
    BinaryExpr: { bg: '#06b6d4', text: '#fff' },
    Literal: { bg: '#f59e0b', text: '#000' },
    Identifier: { bg: '#10b981', text: '#fff' },
    Type: { bg: '#6366f1', text: '#fff' },
    default: { bg: '#64748b', text: '#fff' }
};

const NODE_WIDTH = 120;
const NODE_HEIGHT = 40;
const LEVEL_HEIGHT = 80;
const SIBLING_GAP = 20;

// Calculate tree layout
function layoutTree(node, depth = 0, xOffset = 0) {
    if (!node) return { node: null, width: 0 };

    const children = node.children?.filter(Boolean) || [];

    if (children.length === 0) {
        return {
            node: {
                ...node,
                x: xOffset,
                y: depth * LEVEL_HEIGHT,
                layoutChildren: []
            },
            width: NODE_WIDTH
        };
    }

    let totalWidth = 0;
    const layoutChildren = [];

    for (const child of children) {
        const result = layoutTree(child, depth + 1, xOffset + totalWidth);
        layoutChildren.push(result.node);
        totalWidth += result.width + SIBLING_GAP;
    }

    totalWidth -= SIBLING_GAP; // Remove last gap

    // Center parent over children
    const firstChild = layoutChildren[0];
    const lastChild = layoutChildren[layoutChildren.length - 1];
    const centerX = (firstChild.x + lastChild.x) / 2;

    return {
        node: {
            ...node,
            x: centerX,
            y: depth * LEVEL_HEIGHT,
            layoutChildren
        },
        width: Math.max(totalWidth, NODE_WIDTH)
    };
}

// Get display text for a node
function getNodeLabel(node) {
    const kind = node.kind || 'Node';
    const value = node.metadata?.value;

    if (value !== undefined && value !== null) {
        const valStr = String(value);
        if (valStr.length > 10) {
            return `${kind}\n${valStr.substring(0, 8)}...`;
        }
        return `${kind}\n${valStr}`;
    }
    return kind;
}

// Render a node and its edges
function TreeNode({ node, onSelect, selectedId }) {
    const colors = NODE_COLORS[node.kind] || NODE_COLORS.default;
    const isSelected = selectedId === node.id;
    const label = getNodeLabel(node);
    const lines = label.split('\n');

    return (
        <g>
            {/* Edges to children */}
            {node.layoutChildren?.map((child, i) => (
                <path
                    key={`edge-${node.id}-${i}`}
                    d={`M ${node.x + NODE_WIDTH / 2} ${node.y + NODE_HEIGHT}
              C ${node.x + NODE_WIDTH / 2} ${node.y + NODE_HEIGHT + 30},
                ${child.x + NODE_WIDTH / 2} ${child.y - 30},
                ${child.x + NODE_WIDTH / 2} ${child.y}`}
                    fill="none"
                    stroke={isSelected ? '#3b82f6' : '#475569'}
                    strokeWidth={isSelected ? 2 : 1.5}
                    opacity={0.6}
                />
            ))}

            {/* Node rectangle */}
            <rect
                x={node.x}
                y={node.y}
                width={NODE_WIDTH}
                height={NODE_HEIGHT}
                rx={8}
                ry={8}
                fill={colors.bg}
                stroke={isSelected ? '#fff' : 'transparent'}
                strokeWidth={isSelected ? 3 : 0}
                style={{ cursor: 'pointer', filter: isSelected ? 'drop-shadow(0 0 8px rgba(255,255,255,0.5))' : 'none' }}
                onClick={() => onSelect?.(node)}
            />

            {/* Node text */}
            {lines.map((line, i) => (
                <text
                    key={i}
                    x={node.x + NODE_WIDTH / 2}
                    y={node.y + (lines.length === 1 ? NODE_HEIGHT / 2 + 5 : 15 + i * 14)}
                    textAnchor="middle"
                    fill={colors.text}
                    fontSize={lines.length === 1 ? 12 : 10}
                    fontWeight={i === 0 ? 'bold' : 'normal'}
                    fontFamily="system-ui, sans-serif"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                >
                    {line}
                </text>
            ))}

            {/* Recursively render children */}
            {node.layoutChildren?.map((child) => (
                <TreeNode
                    key={child.id}
                    node={child}
                    onSelect={onSelect}
                    selectedId={selectedId}
                />
            ))}
        </g>
    );
}

export const ParseTreeGraph = ({ ast, onSelect, selectedId }) => {
    const containerRef = useRef(null);
    const [transform, setTransform] = useState({ x: 0, y: 40, scale: 1 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Layout the tree
    const layout = ast ? layoutTree(ast) : null;
    const rootNode = layout?.node;
    const treeWidth = layout?.width || 0;

    // Center the tree initially
    useEffect(() => {
        if (containerRef.current && treeWidth > 0) {
            const containerWidth = containerRef.current.clientWidth;
            setTransform(prev => ({
                ...prev,
                x: Math.max(40, (containerWidth - treeWidth) / 2)
            }));
        }
    }, [treeWidth, ast]);

    const handleMouseDown = (e) => {
        if (e.target.tagName === 'rect') return; // Don't drag when clicking nodes
        setIsDragging(true);
        setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setTransform(prev => ({
            ...prev,
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        }));
    };

    const handleMouseUp = () => setIsDragging(false);

    const handleWheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setTransform(prev => ({
            ...prev,
            scale: Math.max(0.3, Math.min(2, prev.scale * delta))
        }));
    };

    const zoomIn = () => setTransform(prev => ({ ...prev, scale: Math.min(2, prev.scale * 1.2) }));
    const zoomOut = () => setTransform(prev => ({ ...prev, scale: Math.max(0.3, prev.scale * 0.8) }));
    const resetView = () => {
        if (containerRef.current && treeWidth > 0) {
            const containerWidth = containerRef.current.clientWidth;
            setTransform({
                x: Math.max(40, (containerWidth - treeWidth) / 2),
                y: 40,
                scale: 1
            });
        }
    };

    if (!ast) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground/60 gap-3">
                <div className="w-16 h-16 border-4 border-dashed border-muted rounded-full animate-pulse flex items-center justify-center">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="5" r="3" />
                        <line x1="12" y1="8" x2="12" y2="14" />
                        <circle cx="6" cy="19" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <line x1="12" y1="14" x2="6" y2="16" />
                        <line x1="12" y1="14" x2="18" y2="16" />
                    </svg>
                </div>
                <p className="text-sm font-medium italic">Run code to see parse tree...</p>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full overflow-hidden" ref={containerRef}>
            {/* Toolbar */}
            <div className="absolute top-3 right-3 flex gap-1 z-10">
                <button
                    onClick={zoomIn}
                    className="p-1.5 bg-card/80 backdrop-blur border rounded-lg hover:bg-muted transition-colors"
                    title="Zoom In"
                >
                    <ZoomIn size={14} />
                </button>
                <button
                    onClick={zoomOut}
                    className="p-1.5 bg-card/80 backdrop-blur border rounded-lg hover:bg-muted transition-colors"
                    title="Zoom Out"
                >
                    <ZoomOut size={14} />
                </button>
                <button
                    onClick={resetView}
                    className="p-1.5 bg-card/80 backdrop-blur border rounded-lg hover:bg-muted transition-colors"
                    title="Reset View"
                >
                    <Maximize2 size={14} />
                </button>
            </div>

            {/* Legend */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1 z-10 max-w-[200px]">
                {['Program', 'VarDecl', 'IfStmt', 'BinaryExpr', 'Literal', 'Identifier'].map(kind => {
                    const colors = NODE_COLORS[kind];
                    return (
                        <div
                            key={kind}
                            className="flex items-center gap-1 px-1.5 py-0.5 bg-card/80 backdrop-blur border rounded text-[8px]"
                        >
                            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: colors.bg }} />
                            <span>{kind}</span>
                        </div>
                    );
                })}
            </div>

            {/* SVG Canvas */}
            <svg
                width="100%"
                height="100%"
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
            >
                <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
                    {rootNode && (
                        <TreeNode
                            node={rootNode}
                            onSelect={onSelect}
                            selectedId={selectedId}
                        />
                    )}
                </g>
            </svg>
        </div>
    );
};
