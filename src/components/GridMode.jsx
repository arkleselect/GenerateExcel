import React, { useState, useEffect } from 'react';
import Grid from './Grid';
import { Header } from './Toolbar';
import { getExcelFile, generateExcel } from '../utils/excelGenerator';
import { saveToLocal, shareFile } from '../utils/fileHandler';

import ExportModal from './ExportModal';
import TitleModal from './TitleModal';
import { EXCEL_CONFIG, pxToExcelUnit } from '../utils/constants';

function GridMode({ onBack, initialData, initialFileName, setIsDirty, setIsModalOpen }) {
    // ... (existing state) ...
    // Use 2D array of objects: [row][col] = { v: 'val', s: { bold: true, align: 'center', color: '' } }
    const [gridData, setGridData] = useState(() => {
        // 1. If initialData is provided (from Import), use it.
        if (initialData && initialData.length > 0) return initialData;
        return [];
    });

    const [selectedCell, setSelectedCell] = useState(null); // { r: 0, c: 0 }

    const [showExportModal, setShowExportModal] = useState(false);
    const [showTitleModal, setShowTitleModal] = useState(false);
    const [exportTitle, setExportTitle] = useState('');

    // Sync modal state with App
    useEffect(() => {
        setIsModalOpen(showExportModal);
    }, [showExportModal, setIsModalOpen]);

    // Wrapper for setGridData to mark dirty
    const handleSetGridData = (action) => {
        setGridData(action);
        setIsDirty(true);
    };

    const handleBack = () => {
        // App.jsx handles interception via handlePopState/isDirty check
        // We just trigger the back navigation here.
        // If dirty, App.jsx will catch it because we set isDirty(true).
        onBack();
    };



    // Range Selection: { start: {r, c}, end: {r, c} }
    const [selectionRange, setSelectionRange] = useState(null);

    // Helper to check styles of the "active" cell (usually start of selection)
    const getSelectedStyles = () => {
        if (!selectionRange) return {};
        const { r, c } = selectionRange.end; // Use end as active? or start? Usually end is active cell in Excel.
        const row = gridData[r];
        if (row && row[c] && typeof row[c] === 'object') {
            return row[c].s || {};
        }
        return {};
    };

    // Resize State (Lifted from Grid)
    const [colWidths, setColWidths] = useState({});
    const [rowHeights, setRowHeights] = useState({});

    // Default 6 columns A-F
    const [columns, setColumns] = useState(['A', 'B', 'C', 'D', 'E', 'F']);

    // Ensure we have enough rows initially (100) to cover screen even when zoomed out
    const [rowCount, setRowCount] = useState(100);
    const [zoom, setZoom] = useState(1);

    const handleAddRow = () => {
        setRowCount(prev => prev + 1);
    };

    const handleAddColumn = () => {
        setColumns(prev => {
            const nextIndex = prev.length;
            let columnName = "";
            let n = nextIndex;
            while (n >= 0) {
                columnName = String.fromCharCode(n % 26 + 65) + columnName;
                n = Math.floor(n / 26) - 1;
            }
            return [...prev, columnName];
        });
    };

    const handleExportClick = () => {
        setShowExportModal(true);
    };

    const handleShare = async (fileName, mode) => {
        try {
            // Prepare Options for Auto-Fit / Manual Resize
            const sheetCols = [];
            const sheetRows = [];

            // 1. Column Widths
            // Using standard Excel defaults, no scaling needed if we set defaults correctly.
            columns.forEach((_, index) => {
                if (colWidths[index]) {
                    sheetCols[index] = { wpx: pxToExcelUnit(colWidths[index]) };
                } else {
                    sheetCols[index] = { wpx: pxToExcelUnit(EXCEL_CONFIG.defaultColWidthPx) };
                }
            });

            // 2. Row Heights
            const maxRowIndex = Math.max(
                gridData.length,
                ...Object.keys(rowHeights).map(Number)
            );

            for (let r = 0; r <= maxRowIndex; r++) {
                if (rowHeights[r]) {
                    sheetRows[r] = { hpx: pxToExcelUnit(rowHeights[r]) };
                } else {
                    sheetRows[r] = { hpx: pxToExcelUnit(EXCEL_CONFIG.defaultRowHeightPx) };
                }
            }

            let finalData = gridData;
            const options = { cols: sheetCols, rows: sheetRows };

            // Handle Title Insertion
            if (exportTitle) {
                // 1. Calculate max used column index in the ORIGINAL gridData
                let maxC = 0;
                gridData.forEach(row => {
                    if (row) {
                        row.forEach((cell, cIndex) => {
                            if (cell && (cell.v || cell.s)) {
                                if (cIndex > maxC) maxC = cIndex;
                            }
                        });
                    }
                });

                if (maxC === 0 && columns.length > 1) {
                    // Check if grid is truly empty.
                    const hasData = gridData.some(row => row && row.some(c => c && c.v));
                    if (!hasData) {
                        maxC = columns.length - 1;
                    }
                }

                // 2. Create Title Row
                // Must populate ALL cells in the merge range with the border style,
                // otherwise default borders will show up for the underlying cells.
                // NOTE: To remove borders, we must OMIT the keys (top, left, right) entirely.
                // Explicitly setting style: "none" might be interpreted incorrectly or default to thin.
                const titleBorder = {
                    bottom: { style: "thin", color: { rgb: "000000" } },
                    top: { style: "thin", color: { rgb: "FFFFFF" } },
                    left: { style: "thin", color: { rgb: "FFFFFF" } },
                    right: { style: "thin", color: { rgb: "FFFFFF" } }
                };

                const titleRow = [];
                for (let c = 0; c <= maxC; c++) {
                    if (c === 0) {
                        titleRow.push({
                            v: exportTitle,
                            s: {
                                bold: true,
                                alignment: { horizontal: 'center', vertical: 'center' },
                                font: { sz: 14, bold: true },
                                border: titleBorder
                            }
                        });
                    } else {
                        titleRow.push({
                            v: ' ',
                            s: {
                                border: titleBorder
                            }
                        });
                    }
                }

                console.log("DEBUG: Generated Title Row:", JSON.stringify(titleRow, null, 2));
                console.log("DEBUG: Title Border Object:", JSON.stringify(titleBorder, null, 2));

                // 3. Prepend to data
                finalData = [titleRow, ...gridData];

                // 3. Shift Row Heights ?? 
                // We constructed sheetRows based on original indices. 
                // We need to shift sheetRows + 1 and add a default height for title.
                const newSheetRows = [];
                newSheetRows[0] = { hpx: 30 }; // Title Row Height
                sheetRows.forEach((h, idx) => {
                    newSheetRows[idx + 1] = h;
                });
                options.rows = newSheetRows;

                // maxC already calculated above
                /* 
                   Previously calculated maxC here.
                   Removed to avoid redundancy.
                */

                options.merges = [
                    { s: { r: 0, c: 0 }, e: { r: 0, c: maxC } }
                ];
            }

            const file = getExcelFile(columns, finalData, fileName, options);

            if (mode === 'save') {
                await saveToLocal(file, fileName);
                setIsDirty(false);
                setShowExportModal(false);
            } else if (mode === 'share') {
                await shareFile(file, fileName);
                setIsDirty(false);
                setShowExportModal(false);
            }
        } catch (e) {
            console.error("Operation failed:", e);
            // Error handling is done inside fileHandler for most cases, but we can catch unexpected ones
        }
    };

    const handleAutoFit = () => {
        const newColWidths = { ...colWidths };
        const newRowHeights = { ...rowHeights };

        // 1. Calibration (Refined)
        // Formula: WidthPx = (Chars * 13) + 6  <-- Reduced from 17 based on user feedback "too wide"
        const PX_PER_CHAR = 10;
        const BASE_PADDING_PX = 6;
        const MAX_CHARS_PER_LINE = 10;

        // Max Width = (10 * 13) + 6 = 136px
        const MAX_COL_WIDTH = (MAX_CHARS_PER_LINE * PX_PER_CHAR) + BASE_PADDING_PX;
        const MIN_COL_WIDTH = EXCEL_CONFIG.defaultColWidthPx; // 64px

        // 2. Calculate Column Widths
        columns.forEach((_, colIndex) => {
            let maxContentWidth = 0;

            // Scan all rows for this column
            gridData.forEach(row => {
                if (row && row[colIndex]) {
                    const val = String(row[colIndex].v || '');
                    let charCount = 0;
                    // Count characters
                    for (let char of val) {
                        // Chinese: 1, English/Number: 0.5? 
                        // User's data (5 chars, 8 chars, 9 chars) likely refers to full-width chars.
                        // Let's assume standard count: Full-width = 1, Half-width = 0.5
                        charCount += (char.charCodeAt(0) > 255 ? 1.0 : 0.5);
                    }

                    // Apply Formula
                    const pxWidth = (charCount * PX_PER_CHAR) + BASE_PADDING_PX;

                    if (pxWidth > maxContentWidth) maxContentWidth = pxWidth;
                }
            });

            // Logic:
            // If text <= 10 chars (MAX_COL_WIDTH), expand to fit.
            // If text > 10 chars, cap at MAX_COL_WIDTH.

            let finalWidth = Math.min(maxContentWidth, MAX_COL_WIDTH);

            // But never smaller than default 64px
            finalWidth = Math.max(finalWidth, MIN_COL_WIDTH);

            // Add a tiny buffer for browser rendering (1-2px) if it's exact fit
            if (finalWidth < MAX_COL_WIDTH && finalWidth > MIN_COL_WIDTH) {
                finalWidth += 2;
            }

            newColWidths[colIndex] = finalWidth;
        });

        // 3. Calculate Row Heights (Wrap)
        gridData.forEach((row, rowIndex) => {
            if (!row) return;
            let maxLines = 1;

            row.forEach((cell, colIndex) => {
                const val = String(cell?.v || '');
                if (!val) return;

                const colWidth = newColWidths[colIndex]; // Width decided in step 2

                // Re-calculate text pixel width for this specific cell
                let charCount = 0;
                for (let char of val) {
                    charCount += (char.charCodeAt(0) > 255 ? 1.0 : 0.5);
                }
                const textPxWidth = (charCount * PX_PER_CHAR) + BASE_PADDING_PX;

                // If text width exceeds column width, we need to wrap
                // Available content width is colWidth (assuming 0 padding in Grid.jsx)
                // However, our formula includes a +6px base padding which might be visual padding in Excel?
                // In Web App with px-0, available width is exactly colWidth.
                if (textPxWidth > colWidth) {
                    // Calculate lines
                    // Use conservative wrap estimation
                    maxLines = Math.max(maxLines, Math.ceil(textPxWidth / colWidth));
                }
            });

            // Update row height
            if (maxLines > 1) {
                // User felt previous height (maxLines * 21) was too tall.
                // Switching to a tighter line height for wrapping:
                // Font 9.2px + ~6px padding = ~15px per line.
                // 2 lines = 30px (was 42px).
                const LINE_HEIGHT_PADDING = 2; // Reduced from 6 based on user feedback to prevent rows being too tall
                const LINE_HEIGHT = EXCEL_CONFIG.fontSizePx + LINE_HEIGHT_PADDING;

                newRowHeights[rowIndex] = Math.max(
                    EXCEL_CONFIG.defaultRowHeightPx,
                    maxLines * LINE_HEIGHT
                );
            } else {
                newRowHeights[rowIndex] = EXCEL_CONFIG.defaultRowHeightPx;
            }
        });

        setColWidths(newColWidths);
        setRowHeights(newRowHeights);
    };

    const handleFormat = (type, value) => {
        if (!selectionRange) return;

        setGridData(prev => {
            const newData = [...prev];

            const startR = Math.min(selectionRange.start.r, selectionRange.end.r);
            const endR = Math.max(selectionRange.start.r, selectionRange.end.r);
            const startC = Math.min(selectionRange.start.c, selectionRange.end.c);
            const endC = Math.max(selectionRange.start.c, selectionRange.end.c);

            for (let r = startR; r <= endR; r++) {
                if (!newData[r]) newData[r] = [];
                for (let c = startC; c <= endC; c++) {
                    let cell = newData[r][c];
                    // Normalize
                    if (!cell || typeof cell !== 'object') {
                        cell = { v: cell || '', s: {} };
                    } else {
                        cell = { ...cell, s: { ...cell.s } }; // clone style
                    }

                    // Apply style
                    if (type === 'bold') cell.s.bold = !cell.s.bold;
                    // Removed: Align, Color, Border logic as UI buttons are removed.

                    if (type === 'fontSizeIncrease') {
                        const current = cell.s.fontSize || EXCEL_CONFIG.fontSizePx;
                        // No upper limit, increment by 2
                        cell.s.fontSize = current + 2;
                    }

                    if (type === 'fontSizeDecrease') {
                        const current = cell.s.fontSize || EXCEL_CONFIG.fontSizePx;
                        // Min 10, decrement by 2
                        cell.s.fontSize = Math.max(10, current - 2);
                    }

                    newData[r][c] = cell;
                }
            }
            return newData;
        });
        setIsDirty(true);
    };

    // Dynamic Column Generation
    const containerRef = React.useRef(null);

    const checkAndFillColumns = React.useCallback(() => {
        if (!containerRef.current) return;

        const containerWidth = containerRef.current.clientWidth;
        // Calculate total width of current columns
        /* 
           Note: colWidths stores widths for specific indices. 
           For indices not in colWidths, it uses default.
        */
        let totalWidth = 0;
        columns.forEach((_, index) => {
            totalWidth += (colWidths[index] || EXCEL_CONFIG.defaultColWidthPx);
        });

        // Current rendered width (affected by zoom)
        const currentRenderedWidth = totalWidth * zoom;

        console.log(`GridMode Check: Zoom=${zoom}, ContainerWidth=${containerWidth}, TotalColWidth=${totalWidth}, RenderedWidth=${currentRenderedWidth}`);

        // If rendered width < container width, we have whitespace.
        if (currentRenderedWidth < containerWidth) {
            // Need more columns.
            const remainingSpace = containerWidth - currentRenderedWidth;
            // How many default columns to fill?
            // Need to account for zoom: each new column is `default * zoom` wide on screen.
            const scaledDefaultWidth = EXCEL_CONFIG.defaultColWidthPx * zoom;

            // Add a buffer of 1-2 columns to be safe
            const colsToAdd = Math.ceil(remainingSpace / scaledDefaultWidth) + 1;

            console.log(`GridMode Filling: ExistingCols=${columns.length}, Adding ${colsToAdd} cols`);

            if (colsToAdd > 0) {
                setColumns(prev => {
                    const newCols = [...prev];
                    let nextIndex = prev.length;

                    for (let i = 0; i < colsToAdd; i++) {
                        let columnName = "";
                        let n = nextIndex + i;
                        while (n >= 0) {
                            columnName = String.fromCharCode(n % 26 + 65) + columnName;
                            n = Math.floor(n / 26) - 1;
                        }
                        newCols.push(columnName);
                    }
                    return newCols;
                });
            }
        }
    }, [colWidths, zoom, columns.length]);

    // Check on Zoom or ColWidth changes
    useEffect(() => {
        checkAndFillColumns();
    }, [zoom, checkAndFillColumns]);

    // Also check on mount / resize
    useEffect(() => {
        checkAndFillColumns();
        window.addEventListener('resize', checkAndFillColumns);
        return () => window.removeEventListener('resize', checkAndFillColumns);
    }, [checkAndFillColumns]);


    return (
        <div className="flex flex-col h-screen w-full bg-[#fafafa] text-gray-900 font-sans">
            <Header
                onExport={null}
                onBack={handleBack}
                onFormat={handleFormat}
                onAutoFit={handleAutoFit}
                selectedFormat={getSelectedStyles()}
                onZoomIn={() => setZoom(prev => Math.min(prev + 0.1, 2))}
                onZoomOut={() => setZoom(prev => Math.max(prev - 0.1, 0.5))}
            />

            <main className="flex-1 overflow-hidden relative pb-20 touch-none">
                <div
                    ref={containerRef}
                    className="w-full h-full overflow-auto touch-pan-x touch-pan-y"
                    onTouchStart={(e) => {
                        if (e.touches.length === 2) {
                            // Start Pinch
                            const dist = Math.hypot(
                                e.touches[0].clientX - e.touches[1].clientX,
                                e.touches[0].clientY - e.touches[1].clientY
                            );
                            window.pinchStartDist = dist;
                            window.pinchStartZoom = zoom;
                        }
                    }}
                    onTouchMove={(e) => {
                        if (e.touches.length === 2 && window.pinchStartDist) {
                            // Resizing Pinch
                            const dist = Math.hypot(
                                e.touches[0].clientX - e.touches[1].clientX,
                                e.touches[0].clientY - e.touches[1].clientY
                            );
                            const scale = dist / window.pinchStartDist;
                            const newZoom = Math.min(Math.max(window.pinchStartZoom * scale, 0.5), 3);
                            setZoom(newZoom);
                        }
                    }}
                    onTouchEnd={() => {
                        window.pinchStartDist = null;
                        window.pinchStartZoom = null;
                    }}
                >
                    <div style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: 'top left',
                        // Fix for Right Side Cutoff:
                        // When we zoom out (e.g. 0.5), the element shrinks.
                        // If width is 100%, it becomes 50% of the parent visually, leaving invalid background.
                        // We must inverse-scale the internal size to ensure it always visual fills 100% of parent.
                        minWidth: `${100 / zoom}%`,
                        minHeight: `${100 / zoom}%`
                    }}>
                        <Grid
                            data={gridData}
                            setData={handleSetGridData}
                            selectedCell={selectedCell}
                            setSelectedCell={setSelectedCell}
                            selectionRange={selectionRange}
                            setSelectionRange={setSelectionRange}
                            columns={columns}
                            rowCount={rowCount}
                            onAddRow={handleAddRow}
                            onAddColumn={handleAddColumn}
                            colWidths={colWidths}
                            setColWidths={setColWidths}
                            rowHeights={rowHeights}
                            setRowHeights={setRowHeights}
                        />
                    </div>
                </div>
            </main>

            {/* Fixed Bottom Export Bar */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 z-10 flex gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
                <div className="flex-1 flex flex-col justify-center">
                    {/* Removed text as requested */}
                </div>
                <div className="flex justify-end gap-3">
                    <button
                        onClick={() => setShowTitleModal(true)}
                        className="px-4 py-2.5 rounded-lg font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 transition-colors touch-manipulation"
                    >
                        {exportTitle ? `标题: ${exportTitle}` : '设置标题'}
                    </button>
                    <button
                        onClick={handleExportClick}
                        className="bg-[#07C160] hover:bg-[#06ad56] text-white px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors flex items-center justify-center space-x-2 active:scale-95 touch-manipulation"
                    >
                        <span>导出 Excel</span>
                    </button>
                </div>
            </div>



            <ExportModal
                isOpen={showExportModal}
                onClose={() => setShowExportModal(false)}
                defaultFileName={initialFileName}
                onShare={handleShare}
            />

            <TitleModal
                isOpen={showTitleModal}
                onClose={() => setShowTitleModal(false)}
                onConfirm={setExportTitle}
                initialTitle={exportTitle}
            />
        </div>
    );
}

export default GridMode;
