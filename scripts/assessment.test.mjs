import test from "node:test"
import assert from "node:assert/strict"
import { gradePaper, validOption, snapshotQuestion, timeRemaining } from "../src/lib/assessment.mjs"

const questionSnapshot = snapshotQuestion({content: "What is 2 + 2?", options: ["3", "4", "5"], correctOption: 1})
test("grade assigned paper with correct, incorrect and skipped answers", () => {
  assert.deepEqual(gradePaper([1, 0, null].map(userAnswer => ({questionSnapshot, userAnswer})), 5, -1),
    {correct: 1, incorrect: 1, skipped: 1, attempted: 2, score: 4, accuracy: 50})
})
test("reject unknown questions and out-of-range answers rather than awarding marks", () => {
  assert.throws(() => gradePaper([{questionSnapshot: null, userAnswer: 0}], 5, -1))
  assert.throws(() => gradePaper([{questionSnapshot, userAnswer: 3}], 5, -1))
  for (const index of [-1, 1.5, "1", NaN, Infinity, 3]) assert.equal(validOption(["a", "b", "c"], index), false)
  assert.equal(snapshotQuestion({content: "Invalid", options: ["a", ""], correctOption: 0}), null)
})
test("deadline uses server time and never returns negative time", () => {
  const start = new Date(1000)
  assert.equal(timeRemaining(start, 60, 30000), 31)
  assert.equal(timeRemaining(start, 60, 61000), 0)
  assert.equal(timeRemaining(start, 60, 90000), 0)
  assert.equal(timeRemaining(start, 60, 0), 60)
})
