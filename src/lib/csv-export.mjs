/** @param {unknown} value */
export function csvCell(value) {
  let text = String(value ?? "")
  // Prevent spreadsheet formula execution in exported user-provided text.
  if (/^[\s\uFEFF]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
/** @param {unknown[][]} rows */
export function csvRows(rows) { return rows.map(row => row.map(csvCell).join(",")).join("\r\n") }
