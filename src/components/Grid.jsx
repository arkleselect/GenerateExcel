import React from 'react';

import { Plus } from 'lucide-react';
import { EXCEL_CONFIG } from '../utils/constants';

const Grid = ({ data, setData, selectedCell, setSelectedCell, selectionRange, setSelectionRange, columns, onAddRow, onAddColumn, rowCount, colWidths, setColWidths, rowHeights, setRowHeights }) => {
    // Determine row count: prop passed from App
    const displayRows = Array.from({ length: rowCount }, (_, i) => i);

    // Edit Mode State
    const [isEditing, setIsEditing] = React.useState(false);

    // Mouse event handlers for range selection
    const [isDragging, setIsDragging] = React.useState(false);

    // Resize State: Managed by Parent now
    const resizingRef = React.useRef({ type: null, index: null, startPos: 0, startSize: 0 });

    const handleResizeStart = (type, index, e) => {
        // Prevent default browser actions (like text selection or scrolling)
        e.preventDefault();
        e.stopPropagation();

        // CRITICAL FOR MOBILE/TOUCH: Prevent scrolling while dragging
        // This is also handled by CSS `touch-action: none` on the element

        // Capture pointer to track it even if it leaves the element/window
        if (e.target.setPointerCapture) {
            e.target.setPointerCapture(e.pointerId);
        }

        const startSize = type === 'col'
            ? (colWidths[index] || EXCEL_CONFIG.defaultColWidthPx)
            : (rowHeights[index] || EXCEL_CONFIG.defaultRowHeightPx);

        const startPos = type === 'col' ? e.clientX : e.clientY;

        resizingRef.current = { type, index, startPos, startSize, pointerId: e.pointerId };
        document.body.style.cursor = type === 'col' ? 'col-resize' : 'row-resize';
    };

    const handleMouseDown = (r, c) => {
        // Keeping as MouseDown for cell selection or switch to PointerDown? 
        // Cell selection is fine with MouseDown/TouchStart usually, but PointerDown is better unification.
        // For now, let's fix resizing first.

        setIsDragging(true);
        setSelectedCell({ r, c });
        setSelectionRange({ start: { r, c }, end: { r, c } });

        if (selectedCell?.r !== r || selectedCell?.c !== c) {
            setIsEditing(false);
        }
    };

    const handleMouseEnter = (r, c) => {
        if (isDragging && selectionRange) {
            setSelectionRange(prev => ({
                ...prev,
                end: { r, c }
            }));
        }
    };

    // Global Event Listeners for Resize and Drag End
    React.useEffect(() => {
        const handleGlobalMove = (e) => {
            // Resize Logic
            if (resizingRef.current.type) {
                // If using setPointerCapture, we technically don't need global window listener IF we bound onPointerMove to the element.
                // BUT, since we are moving the handle itself, global listener is safer to avoid coordinate confusion.
                // We just use Capture to ensure the events keep firing.

                const { type, index, startPos, startSize } = resizingRef.current;
                const currentPos = type === 'col' ? e.clientX : e.clientY;
                const diff = currentPos - startPos;

                // Min size constraints
                const minSize = type === 'col' ? EXCEL_CONFIG.minColWidthPx : EXCEL_CONFIG.minRowHeightPx;
                let newSize = startSize + diff;

                if (newSize < minSize) newSize = minSize; // Clamping

                if (type === 'col') {
                    // Optional: RequestAnimationFrame if performance is an issue
                    setColWidths(prev => ({ ...prev, [index]: newSize }));
                } else {
                    setRowHeights(prev => ({ ...prev, [index]: newSize }));
                }
            }
        };

        const handleGlobalUp = (e) => {
            // Stop Resize
            if (resizingRef.current.type) {
                // Release capture if needed (usually auto-released on up)
                if (e.target.releasePointerCapture && resizingRef.current.pointerId) {
                    try {
                        e.target.releasePointerCapture(resizingRef.current.pointerId);
                    } catch (err) { /* ignore */ }
                }

                resizingRef.current = { type: null, index: null, startPos: 0, startSize: 0, pointerId: null };
                document.body.style.cursor = 'default';
            }
            // Stop Cell Selection Drag
            setIsDragging(false);
        };

        // Use pointer events globally
        window.addEventListener('pointermove', handleGlobalMove);
        window.addEventListener('pointerup', handleGlobalUp);
        // Also handling touch/mouse just in case? Pointer covers both.
        return () => {
            window.removeEventListener('pointermove', handleGlobalMove);
            window.removeEventListener('pointerup', handleGlobalUp);
        };
    }, []);

    const isCellSelected = (r, c) => {
        if (!selectionRange) return false;
        const { start, end } = selectionRange;
        const minR = Math.min(start.r, end.r);
        const maxR = Math.max(start.r, end.r);
        const minC = Math.min(start.c, end.c);
        const maxC = Math.max(start.c, end.c);
        return r >= minR && r <= maxR && c >= minC && c <= maxC;
    };

    // Determine the border color for the selection box (simplified logic: just highlight individual cells for now, 
    // or we can draw a box. Drawing a box is harder in HTML table. Highlighting cells is easier.)
    // We already use `isSelected` to color background.

    const handleCellChange = (rowIndex, colIndex, value) => {
        setData(prev => {
            const newData = [...prev];
            if (!newData[rowIndex]) newData[rowIndex] = [];
            const currentCell = newData[rowIndex][colIndex];
            if (typeof currentCell === 'object' && currentCell !== null) {
                newData[rowIndex][colIndex] = { ...currentCell, v: value };
            } else {
                newData[rowIndex][colIndex] = { v: value, s: {} };
            }
            return newData;
        });
    };

    const getCellData = (rowIndex, colIndex) => {
        const row = data[rowIndex];
        if (!row) return { v: '', s: {} };
        const cell = row[colIndex];
        if (typeof cell === 'object' && cell !== null) return cell;
        return { v: cell || '', s: {} };
    };

    return (
        <div className="w-full h-full overflow-auto bg-[#fafafa] relative select-none">
            <table className=" w-max text-sm text-center border-collapse text-gray-800 table-fixed cursor-cell">
                <thead>
                    <tr className="text-[#9ca3af] font-semibold text-xs h-8">
                        {/* Sticky Corner */}
                        <th className="sticky left-0 top-0 z-50 bg-[#1f1f1f] w-12 h-8 border-b border-r border-[#333333]">
                            {/* Triangle in corner */}
                            <div className="absolute right-0.5 bottom-0.5 w-0 h-0 border-b-[8px] border-r-[8px] border-t-[8px] border-l-[8px] border-b-transparent border-r-[#555] border-t-transparent border-l-transparent transform rotate-45"></div>
                        </th>

                        {/* Dynamic Columns */}
                        {columns.map((col, index) => {
                            const isColActive = selectedCell?.c === index;
                            return (
                                <th
                                    key={index}
                                    className={`sticky top-0 z-40 h-8 border-r border-[#333333] relative group transition-colors select-none ${isColActive ? 'bg-[#1f1f1f] text-[#107C41]' : 'bg-[#1f1f1f] text-gray-300'}`}
                                    style={{
                                        width: colWidths[index] || EXCEL_CONFIG.defaultColWidthPx,
                                        minWidth: colWidths[index] || EXCEL_CONFIG.defaultColWidthPx,
                                        borderBottom: isColActive ? '2px solid #107C41' : '1px solid #333333'
                                    }}
                                >
                                    {col}
                                    <div
                                        className="absolute right-0 top-0 w-2 h-full cursor-col-resize hover:bg-[#107C41] z-50 transition-colors opacity-0 group-hover:opacity-100 touch-none"
                                        style={{ touchAction: 'none' }}
                                        onPointerDown={(e) => handleResizeStart('col', index, e)}
                                    />
                                </th>
                            );
                        })}

                        {/* Add Column Button */}
                        <th className="sticky top-0 z-40 bg-[#1f1f1f] h-8 w-10 border-b border-[#333333]">
                            <button
                                onClick={onAddColumn}
                                className="w-full h-full flex items-center justify-center hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <Plus size={16} />
                            </button>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {displayRows.map((rowIndex) => (
                        <tr
                            key={rowIndex}
                            style={{ height: rowHeights[rowIndex] || EXCEL_CONFIG.defaultRowHeightPx }}
                        >
                            {/* Sticky Row Number */}
                            <td
                                className={`sticky left-0 z-30 border-b border-r border-[#333333] font-semibold text-xs text-center w-12 relative group select-none ${selectedCell?.r === rowIndex ? 'bg-[#1f1f1f] text-[#107C41]' : 'bg-[#1f1f1f] text-gray-400'}`}
                            >
                                <div className="w-full h-full flex items-center justify-center overflow-hidden leading-none pointer-events-none">
                                    {rowIndex + 1}
                                </div>
                                <div
                                    className="absolute bottom-0 left-0 w-full h-2 cursor-row-resize hover:bg-[#107C41] z-50 transition-colors opacity-0 group-hover:opacity-100 touch-none"
                                    style={{ touchAction: 'none' }}
                                    onPointerDown={(e) => handleResizeStart('row', rowIndex, e)}
                                />
                            </td>

                            {columns.map((_, colIndex) => {
                                const { v, s } = getCellData(rowIndex, colIndex);
                                const isActive = selectedCell?.r === rowIndex && selectedCell?.c === colIndex;
                                const isSelected = isCellSelected(rowIndex, colIndex);
                                const isRed = s.color === '#EF4444';
                                const hasBorder = s.border;

                                const fontSize = s.fontSize || EXCEL_CONFIG.fontSizePx;

                                const fontWeight = s.bold ? 'bold' : 'normal';
                                const textAlign = s.align || 'center';
                                const color = isRed ? '#EF4444' : 'inherit';
                                const backgroundColor = isSelected ? (isActive ? '#ffffff' : 'rgba(16, 124, 65, 0.1)') : '#ffffff';

                                // BORDER LOGIC:
                                // Base grid: border-b border-r border-gray-300 (Applied to all via className)
                                // Manual Border: ring-1 ring-black ring-inset (Visual overlay, doesn't conflict with layout)
                                // Using ring-inset ensures it's visible even with sticky headers (inside cell)
                                const baseBorder = 'border-b border-r border-gray-300'; // Standard cell borders
                                const manualBorder = hasBorder ? 'ring-1 ring-black ring-inset' : ''; // User added borders

                                return (
                                    <td
                                        key={colIndex}
                                        className={`p-0 transition-colors ${isSelected ? 'relative z-10' : ''} ${baseBorder} ${manualBorder}`}
                                        style={{ backgroundColor, width: colWidths[colIndex] || EXCEL_CONFIG.defaultColWidthPx, minWidth: colWidths[colIndex] || EXCEL_CONFIG.defaultColWidthPx }}
                                        onPointerDown={() => handleMouseDown(rowIndex, colIndex)}
                                        onMouseEnter={() => handleMouseEnter(rowIndex, colIndex)}
                                        onDoubleClick={() => setIsEditing(true)}
                                    >
                                        {isActive && isEditing ? (
                                            <textarea
                                                className="w-full h-full bg-transparent focus:outline-none px-[1px] block resize-none overflow-hidden items-center justify-center flex flex-col leading-none whitespace-pre-wrap word-break-all pointer-events-auto"
                                                style={{
                                                    fontWeight,
                                                    textAlign,
                                                    color,
                                                    fontSize: `${fontSize}px`,
                                                    fontFamily: EXCEL_CONFIG.fontFamily,
                                                }}
                                                value={v}
                                                onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value)}
                                                onBlur={() => setIsEditing(false)}
                                                ref={(input) => {
                                                    if (input && document.activeElement !== input) {
                                                        input.focus({ preventScroll: true });
                                                    }
                                                }}
                                            />
                                        ) : (
                                            <div
                                                className="w-full h-full px-[1px] overflow-hidden flex flex-col justify-center leading-none whitespace-pre-wrap word-break-all select-none"
                                                style={{
                                                    fontWeight,
                                                    textAlign,
                                                    color,
                                                    fontSize: `${fontSize}px`,
                                                    fontFamily: EXCEL_CONFIG.fontFamily,
                                                }}
                                            >
                                                {v}
                                            </div>
                                        )}
                                        {/* Selection rectangle overlay */}
                                        {selectionRange &&
                                            rowIndex >= Math.min(selectionRange.start.r, selectionRange.end.r) &&
                                            rowIndex <= Math.max(selectionRange.start.r, selectionRange.end.r) &&
                                            colIndex >= Math.min(selectionRange.start.c, selectionRange.end.c) &&
                                            colIndex <= Math.max(selectionRange.start.c, selectionRange.end.c) && (
                                                <>
                                                    <div
                                                        className="absolute inset-0 z-20"
                                                        style={{
                                                            border: '2px solid #107C41',
                                                            pointerEvents: 'none',
                                                        }}
                                                    />
                                                    {/* Fill Handle (Bottom Right of the Main Selection) - Display only on the bottom-right-most cell of selection */}
                                                    {rowIndex === Math.max(selectionRange.start.r, selectionRange.end.r) &&
                                                        colIndex === Math.max(selectionRange.start.c, selectionRange.end.c) && (
                                                            <div
                                                                className="absolute -bottom-[5px] -right-[5px] w-2.5 h-2.5 bg-[#107C41] z-30 border border-white cursor-crosshair"
                                                                style={{
                                                                    pointerEvents: 'none' // For now no drag fill logic
                                                                }}
                                                            />
                                                        )}
                                                </>
                                            )}
                                    </td>
                                );
                            })}

                            {/* Empty cell under Add Column button */}
                            <td className="border-b border-gray-300 bg-transparent"></td>
                        </tr>
                    ))}

                    {/* Add Row Button Row */}
                    <tr>
                        <td className="sticky left-0 z-30 bg-[#1f1f1f] border-r border-[#333333] h-10 w-12">
                            <button
                                onClick={onAddRow}
                                className="w-full h-full flex items-center justify-center hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <Plus size={16} />
                            </button>
                        </td>
                        <td colSpan={columns.length + 1} className="h-10 hover:bg-gray-50" onClick={onAddRow}>
                            {/* Click anywhere on this empty row to add? Or just the button? button is safer.*/}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
};

export default Grid;
