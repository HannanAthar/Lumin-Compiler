import React, { useRef, useEffect } from 'react';

export const Editor = ({ value, onChange, highlightRange }) => {
    const textareaRef = useRef(null);
    const backdropRef = useRef(null);

    const lines = value.split('\n');

    useEffect(() => {
        if (backdropRef.current && textareaRef.current) {
            backdropRef.current.scrollTop = textareaRef.current.scrollTop;
        }
    }, [value]);

    const handleScroll = (e) => {
        if (backdropRef.current) {
            backdropRef.current.scrollTop = e.target.scrollTop;
        }
    };

    return (
        <div className="relative flex-1 font-mono text-sm overflow-hidden bg-card border rounded-lg shadow-inner group">
            <div className="absolute top-0 left-0 w-10 h-full bg-muted/50 border-r flex flex-col items-end pr-2 pt-4 text-muted-foreground select-none">
                {lines.map((_, i) => (
                    <div key={i} className="leading-6">{i + 1}</div>
                ))}
            </div>

            <div className="relative ml-10 h-full overflow-hidden">
                <div
                    ref={backdropRef}
                    className="absolute inset-0 p-4 leading-6 whitespace-pre pointer-events-none text-transparent"
                    aria-hidden="true"
                >
                    {/* Syntax highlighting or range highlighting could go here */}
                    {value}
                </div>

                <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onScroll={handleScroll}
                    spellCheck="false"
                    className="absolute inset-0 w-full h-full p-4 leading-6 bg-transparent text-foreground outline-none resize-none caret-primary"
                />
            </div>

            {highlightRange && (
                <div className="absolute bottom-4 right-4 bg-primary/10 text-primary text-xs px-2 py-1 rounded border border-primary/20 backdrop-blur-sm">
                    Line {highlightRange.line}, Col {highlightRange.col}
                </div>
            )}
        </div>
    );
};
