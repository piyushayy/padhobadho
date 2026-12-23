import test from "node:test"
import assert from "node:assert/strict"
import { csvCell, csvRows } from "../src/lib/csv-export.mjs"
test("CSV export quotes embedded commas, quotes and newlines", () => {
  assert.equal(csvRows([["A,B", 'a"b', "x\ny"]]), '"A,B","a""b","x\ny"')
})
test("CSV export neutralizes spreadsheet formulas", () => {
  assert.equal(csvCell("=1+1"), '"\'=1+1"')
  assert.equal(csvCell("  @SUM(A1:A2)"), '"\'  @SUM(A1:A2)"')
})
