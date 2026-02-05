import React from 'react';

export const DataTable = ({ columns, data, onRowClick, selectedRowIndex }) => {
    return (
        <div className="w-full overflow-hidden border rounded-lg bg-card">
            <div className="overflow-x-auto max-h-[400px]">
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-muted/90 backdrop-blur-sm z-10 border-b">
                        <tr>
                            {columns.map((col, i) => (
                                <th key={i} className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground italic">
                                    No data available
                                </td>
                            </tr>
                        ) : (
                            data.map((row, i) => (
                                <tr
                                    key={i}
                                    className={`hover:bg-muted/50 cursor-pointer transition-colors ${selectedRowIndex === i ? 'bg-primary/10' : ''}`}
                                    onClick={() => onRowClick && onRowClick(row, i)}
                                >
                                    {columns.map((col, j) => (
                                        <td key={j} className="px-4 py-2 text-sm font-mono whitespace-nowrap">
                                            {col.render ? col.render(row) : row[col.key]}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
