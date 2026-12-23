export function parseQuestionRow(row: Record<string, unknown>) {
    const text = (key: string) => {
        const value = row[key]
        return typeof value === "string" ? value.trim() : ""
    }
    const content = text("question")
    const options = [1, 2, 3, 4].map(i => text(`option${i}`))
    const answer = text("correctOption").toUpperCase()
    const correctOption = /^[A-D]$/.test(answer) ? "ABCD".indexOf(answer)
        : /^[1-4]$/.test(answer) ? Number(answer) - 1 : -1
    const difficulty = text("difficulty").toUpperCase() || "EASY"
    if (!content) throw new Error("Question content missing")
    if (options.some(o => !o) || new Set(options.map(o => o.toLowerCase())).size !== 4) {
        throw new Error("Four distinct, non-empty options required")
    }
    if (correctOption < 0) throw new Error("Correct option must be A-D or 1-4 (one-based)")
    if (difficulty !== "EASY" && difficulty !== "MEDIUM" && difficulty !== "HARD") {
        throw new Error("Invalid difficulty")
    }
    const explanation = text("explanation")
    const sourceUrl = text("sourceUrl")
    const sourcePermission = text("sourcePermission")
    if (content.length > 20_000 || options.some(o => o.length > 10_000) || explanation.length > 30_000 || sourceUrl.length > 2048 || sourcePermission.length > 2000) {
        throw new Error("Question field exceeds the allowed length")
    }
    if (sourceUrl || sourcePermission) {
        const url = URL.canParse(sourceUrl) ? new URL(sourceUrl) : null
        if (!url || url.protocol !== "https:" || url.username || url.password || !sourcePermission) {
            throw new Error("Imported sources require an HTTPS URL and permission details")
        }
    }
    return { content, options, correctOption, difficulty, explanation, sourceUrl, sourcePermission }
}
