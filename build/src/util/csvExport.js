"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildCsvWithBom = exports.escapeCsvCell = void 0;
/** RFC 4180-style escaping for CSV cells */
function escapeCsvCell(val) {
    const s = val == null ? '' : String(val);
    if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
}
exports.escapeCsvCell = escapeCsvCell;
function buildCsvWithBom(rows) {
    const lines = rows.map((cells) => cells.map(escapeCsvCell).join(','));
    return '\uFEFF' + lines.join('\n');
}
exports.buildCsvWithBom = buildCsvWithBom;
//# sourceMappingURL=csvExport.js.map