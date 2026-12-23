"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import Papa from "papaparse"
import { revalidatePath } from "next/cache"
import { parseQuestionRow } from "@/lib/question-csv"
import { createHash } from "node:crypto"
import type { Prisma } from "@prisma/client"

export async function bulkUploadQuestions(formData: FormData) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN" || !session.user.id) return { error: "Unauthorized" }

    const reviewerId = session.user.id
    const file = formData.get("csv_file")
    const preview = formData.get("preview") === "true"
    if (!preview && formData.get("approved") !== "yes") return { error: "Review and approve the batch first" }
    if (!(file instanceof File) || !file.size || file.size > 750_000) return { error: "Choose a CSV file up to 750 KB" }

    const results = Papa.parse<Record<string, string>>(await file.text(), {
        header: true, skipEmptyLines: "greedy", transformHeader: header => header.trim(),
    })
    if (results.errors.length) return { error: `Invalid CSV: ${results.errors[0].message}` }
    if (!results.data.length || results.data.length > 100) return { error: "Provide 1-100 questions per batch" }

    try {
        const subjects = await prisma.subject.findMany({ include: { topics: true } })
        const defaultSubjectId = formData.get("subjectId")
        const defaultTopicId = formData.get("topicId")
        const defaultSubject = subjects.find(s => s.id === defaultSubjectId)
        const defaultTopic = defaultSubject?.topics.find(t => t.id === defaultTopicId)
        if ((defaultSubjectId && !defaultSubject) || (defaultTopicId && !defaultTopic)) {
            return { error: "Invalid subject or topic selection" }
        }

        const errors: string[] = []
        const candidates: (ReturnType<typeof parseQuestionRow> & { subjectId: string; topicId: string; subject: string; topic: string; rowNumber: number })[] = []
        const seen = new Set<string>()
        for (const [index, row] of results.data.entries()) {
            const rowNumber = index + 2
            try {
                const parsed = parseQuestionRow(row)
                const subjectName = row.subject?.trim()
                const topicName = row.topic?.trim()
                const subject = subjectName ? subjects.find(s => s.name.toLowerCase() === subjectName.toLowerCase()) : defaultSubject
                if (!subject || (defaultSubject && defaultSubject.id !== subject.id)) throw new Error("Unknown or conflicting subject")
                const topic = topicName ? subject.topics.find(t => t.name.toLowerCase() === topicName.toLowerCase()) : defaultTopic
                if (!topic || (defaultTopic && defaultTopic.id !== topic.id)) throw new Error("Unknown or conflicting topic")
                const key = JSON.stringify([subject.id, topic.id, parsed.content])
                if (seen.has(key)) throw new Error("Duplicate question in this batch")
                seen.add(key)
                candidates.push({ ...parsed, subjectId: subject.id, topicId: topic.id, subject: subject.name, topic: topic.name, rowNumber })
            } catch (error) {
                errors.push(`Row ${rowNumber}: ${error instanceof Error ? error.message : "Invalid question"}`)
            }
        }

        async function review(db: Prisma.TransactionClient) {
            const matches = candidates.length ? await db.question.findMany({
                where: { OR: candidates.map(q => ({ subjectId: q.subjectId, topicId: q.topicId, content: q.content })) },
                select: { subjectId: true, topicId: true, content: true },
            }) : []
            const existing = new Set(matches.map(q => JSON.stringify([q.subjectId, q.topicId, q.content])))
            const valid = candidates.filter(q => {
                if (!existing.has(JSON.stringify([q.subjectId, q.topicId, q.content]))) return true
                errors.push(`Row ${q.rowNumber}: Duplicate question skipped`)
                return false
            })
            const reviewHash = createHash("sha256").update(JSON.stringify(valid)).digest("hex")
            return { valid, reviewHash }
        }

        if (preview) {
            const { valid, reviewHash } = await review(prisma)
            return { count: valid.length, errors, questions: valid, reviewHash }
        }

        const published = await prisma.$transaction(async tx => {
            // Serialize publications so a concurrent CSV import cannot invalidate duplicate review.
            await tx.$executeRaw`LOCK TABLE "Question" IN SHARE ROW EXCLUSIVE MODE`
            const { valid, reviewHash } = await review(tx)
            if (formData.get("reviewHash") !== reviewHash) return { error: "The batch changed since preview. Review it again." }
            if (!valid.length) return { count: 0, errors }
            const result = await tx.question.createMany({ data: valid.map(q => ({
                subjectId: q.subjectId, topicId: q.topicId, content: q.content, options: q.options,
                difficulty: q.difficulty, correctOption: q.correctOption, explanation: q.explanation || undefined,
                sourceUrl: q.sourceUrl || null,
                sourcePermission: q.sourcePermission || "Permission attested during CSV review; no external source supplied.",
                reviewedAt: new Date(), reviewedById: reviewerId,
            })) })
            return { count: result.count, errors }
        }, { timeout: 30000 })
        if ("count" in published && published.count) {
            revalidatePath("/admin/questions")
            revalidatePath("/practice")
            revalidatePath("/mock-test")
        }
        return published
    } catch (error) {
        console.error("Question CSV import failed", error)
        return { error: "Question import failed. Check the database connection and retry the preview." }
    }
}
