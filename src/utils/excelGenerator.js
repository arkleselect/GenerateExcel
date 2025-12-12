import * as XLSX from 'xlsx-js-style';
import { EXCEL_CONFIG } from './constants';

// Helper to create the workbook object
// Helper to create the workbook object
const createWorkbook = (columns, data, options = {}) => {
    // 1. Calculate Bounding Box (Max used row / col)
    let maxR = 0;
    let maxC = 0;

    data.forEach((row, r) => {
        if (!row) return;
        row.forEach((cell, c) => {
            if (cell) {
                let hasContent = false;
                if (typeof cell === 'object') {
                    hasContent = (cell.v && String(cell.v).trim() !== '') || (cell.s && Object.keys(cell.s).length > 0);
                } else {
                    hasContent = String(cell).trim() !== '';
                }

                if (hasContent) {
                    if (r > maxR) maxR = r;
                    if (c > maxC) maxC = c;
                }
            }
        });
    });

    const allRows = [];
    const thinBorder = { style: "thin", color: { rgb: "000000" } };
    const borderObjTemplate = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

    for (let r = 0; r <= maxR; r++) {
        const rowData = [];
        for (let c = 0; c <= maxC; c++) {
            let cellData = (data[r] && data[r][c]) ? data[r][c] : null;

            if (!cellData || typeof cellData !== 'object') {
                cellData = { v: cellData || '', s: {} };
            }

            const val = cellData.v || '';
            const styles = cellData.s || {};

            const xlsxStyle = {
                alignment: { vertical: "center", horizontal: "center", wrapText: true },
                font: { name: EXCEL_CONFIG.fontFamily.split(',')[0].replace(/['"]/g, '').trim(), sz: EXCEL_CONFIG.fontSizePt }, // Default 11pt
                border: { ...borderObjTemplate },
            };

            // Merge optional styles carefully
            if (styles.font) xlsxStyle.font = { ...xlsxStyle.font, ...styles.font };
            if (styles.alignment) xlsxStyle.alignment = { ...xlsxStyle.alignment, ...styles.alignment };
            if (styles.fill) xlsxStyle.fill = styles.fill;

            if (styles.bold) xlsxStyle.font.bold = true;

            // Explicit override if align is present in state
            if (styles.align) xlsxStyle.alignment.horizontal = styles.align;

            if (styles.color) {
                xlsxStyle.font.color = { rgb: styles.color.replace('#', '') };
            }

            // Custom Border Override
            if (styles.border) {
                xlsxStyle.border = styles.border;
            }

            if (r === 0) {
                console.log(`DEBUG: Row 0 Col ${c} Final Style:`, JSON.stringify(xlsxStyle.border));
            }

            // Handle Font Size for XLSX (Input is px, XLSX uses points)
            // Handle Font Size for XLSX (Input is px, XLSX uses points)
            if (styles.fontSize) {
                // Convert px to pt: pt = px * 0.75
                // 14.67px * 0.75 ~= 11pt
                xlsxStyle.font.sz = styles.fontSize * 0.75;
            }

            rowData.push({
                v: String(val),
                t: 's',
                s: xlsxStyle
            });
        }
        allRows.push(rowData);
    }

    const worksheet = XLSX.utils.aoa_to_sheet([]);
    const rowCount = allRows.length;
    const colCount = allRows.length > 0 ? allRows[0].length : 0;

    const range = { s: { c: 0, r: 0 }, e: { c: colCount - 1, r: rowCount - 1 } };
    worksheet['!ref'] = XLSX.utils.encode_range(range);

    allRows.forEach((row, r) => {
        row.forEach((cell, c) => {
            const cellRef = XLSX.utils.encode_cell({ c, r });
            worksheet[cellRef] = cell;
        });
    });

    // Apply Column Widths
    if (options.cols) {
        worksheet['!cols'] = options.cols;
    } else {
        const wscols = columns.map(() => ({ wch: 9 }));
        worksheet['!cols'] = wscols;
    }

    // Apply Row Heights
    if (options.rows) {
        worksheet['!rows'] = options.rows;
    }

    // Apply Merges
    if (options.merges) {
        worksheet['!merges'] = options.merges;
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    return workbook;
};

export const generateExcel = (columns, data, fileName, options = {}) => {
    const workbook = createWorkbook(columns, data, options);
    XLSX.writeFile(workbook, fileName);
};

export const getExcelFile = (columns, data, fileName, options = {}) => {
    const workbook = createWorkbook(columns, data, options);
    // Write to buffer
    const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    // Create Blob and File
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const file = new File([blob], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    return file;
};
