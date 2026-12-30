export function parseCsvRows(text: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let value = "";
    let insideQuotes = false;
    const csv = text.replace(/^\uFEFF/, "");

    for (let index = 0; index < csv.length; index += 1) {
        const character = csv[index];

        if (insideQuotes) {
            if (character === '"' && csv[index + 1] === '"') {
                value += '"';
                index += 1;
            } else if (character === '"') {
                insideQuotes = false;
            } else {
                value += character;
            }

            continue;
        }

        if (character === '"') {
            if (value.length > 0) {
                throw new Error("The CSV contains a misplaced quote.");
            }

            insideQuotes = true;
        } else if (character === ",") {
            row.push(value);
            value = "";
        } else if (character === "\n" || character === "\r") {
            row.push(value);

            if (row.some((cell) => cell.trim().length > 0)) {
                rows.push(row);
            }

            row = [];
            value = "";

            if (character === "\r" && csv[index + 1] === "\n") {
                index += 1;
            }
        } else {
            value += character;
        }
    }

    if (insideQuotes) {
        throw new Error("The CSV contains an unclosed quoted field.");
    }

    if (value.length > 0 || row.length > 0) {
        row.push(value);

        if (row.some((cell) => cell.trim().length > 0)) {
            rows.push(row);
        }
    }

    return rows;
}

export function escapeCsvCell(value: string): string {
    const safeValue = /^[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replace(/"/g, '""')}"`;
}

export function removeSpreadsheetTextPrefix(value: string): string {
    return /^'[=+\-@]/.test(value) ? value.slice(1) : value;
}
