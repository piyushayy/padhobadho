import test from "node:test"
import assert from "node:assert/strict"
import { parseQuestionRow } from "../src/lib/question-csv.ts"

const row = { question: "What is 7 × 8?", option1: "54", option2: "56", option3: "57", option4: "64" }

test("letters and one-based answers map consistently", () => {
    for (let i = 0; i < 4; i++) {
        assert.equal(parseQuestionRow({ ...row, correctOption: "ABCD"[i] }).correctOption, i)
        assert.equal(parseQuestionRow({ ...row, correctOption: String(i + 1) }).correctOption, i)
    }
})

test("invalid answers and options are rejected rather than guessed", () => {
    for (const correctOption of ["0", "5", "", "E", "wrong", undefined]) {
        assert.throws(() => parseQuestionRow({ ...row, correctOption }), /Correct option/)
    }
    assert.throws(() => parseQuestionRow({ ...row, option4: undefined, correctOption: "B" }), /distinct/)
    assert.throws(() => parseQuestionRow({ ...row, option4: "56", correctOption: "B" }), /distinct/)
})

test("source metadata, difficulty, and whitespace are validated", () => {
    const valid = { ...row, correctOption: " b ", difficulty: " medium ", sourceUrl: "https://example.invalid/quiz", sourcePermission: "Original work" }
    assert.equal(parseQuestionRow(valid).difficulty, "MEDIUM")
    assert.equal(parseQuestionRow(valid).correctOption, 1)
    assert.throws(() => parseQuestionRow({ ...valid, sourcePermission: "" }), /permission/)
    assert.throws(() => parseQuestionRow({ ...valid, sourceUrl: "javascript:alert(1)" }), /HTTPS/)
    assert.throws(() => parseQuestionRow({ ...valid, difficulty: "unknown" }), /difficulty/)
})

test("oversized question fields are rejected", () => {
    assert.throws(() => parseQuestionRow({ ...row, correctOption: "B", question: "x".repeat(20_001) }), /length/)
    assert.throws(() => parseQuestionRow({ ...row, correctOption: "B", explanation: "x".repeat(30_001) }), /length/)
})
