/** @param {unknown} options @param {unknown} index */
export function validOption(options, index) {
  return Array.isArray(options) && options.length >= 2 &&
    options.every(option => typeof option === "string" && option.trim()) &&
    typeof index === "number" && Number.isInteger(index) && index >= 0 && index < options.length
}

/** @param {{content: string, options: unknown, correctOption: number, explanation?: string | null}} question */
export function snapshotQuestion(question) {
  if (!question.content.trim() || !validOption(question.options, question.correctOption)) return null
  return {
    content: question.content,
    options: /** @type {string[]} */ (question.options),
    correctOption: question.correctOption,
    explanation: question.explanation ?? null,
  }
}

/** @param {unknown} snapshot */
export function readSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return null
  const q = /** @type {{content?: unknown, options?: unknown, correctOption?: unknown, explanation?: unknown}} */ (snapshot)
  if (typeof q.content !== "string" || typeof q.correctOption !== "number") return null
  return snapshotQuestion({ content: q.content, options: q.options, correctOption: q.correctOption,
    explanation: typeof q.explanation === "string" ? q.explanation : null })
}

/** @param {Array<{questionSnapshot: unknown, userAnswer: number | null}>} rows @param {number} correctMark @param {number} incorrectMark */
export function gradePaper(rows, correctMark, incorrectMark) {
  let correct = 0
  let incorrect = 0
  let skipped = 0
  for (const row of rows) {
    const question = readSnapshot(row.questionSnapshot)
    if (!question) throw new Error("Invalid assigned question")
    if (row.userAnswer === null) {
      skipped++
    } else {
      if (!validOption(question.options, row.userAnswer)) throw new Error("Invalid recorded answer")
      if (row.userAnswer === question.correctOption) correct++
      else incorrect++
    }
  }
  const attempted = correct + incorrect
  return {
    correct, incorrect, skipped, attempted,
    score: correct * correctMark + incorrect * incorrectMark,
    accuracy: attempted ? 100 * correct / attempted : 0
  }
}

/** @param {Date} start @param {number} durationSeconds @param {number} [now] */
export function timeRemaining(start, durationSeconds, now = Date.now()) {
  return Math.max(0, Math.min(durationSeconds, Math.ceil((start.getTime() + durationSeconds * 1000 - now) / 1000)))
}
