"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { createPracticeSession, submitQuestionAnswer } from "./practice"
import { snapshotQuestion } from "@/lib/assessment.mjs"

export async function getMistakeBankQuestions() {
    const session = await auth()
    if (!session?.user?.id) return []

    const mistakeEntries = await prisma.userQuestionHistory.findMany({
        where: {
            userId: session.user.id,
            isCorrect: false,
        },
        include: {
            question: {
                include: {
                    subject: true,
                    topic: true,
                }
            }
        },
        orderBy: { lastAttempted: "desc" },
        take: 50,
    })

    return mistakeEntries.filter(entry => snapshotQuestion(entry.question)).map(entry => ({
        id: entry.question.id,
        content: entry.question.content,
        options: entry.question.options as string[],
        difficulty: entry.question.difficulty,
        subject: entry.question.subject?.name || "General",
        topic: entry.question.topic?.name || "General",
        attempts: entry.occurrences,
        lastAttempted: entry.lastAttempted,
    }))
}

export async function resolveMistake(questionId: string, selectedOption: number) {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")
    const entry = await prisma.userQuestionHistory.findFirst({
        where: { userId: session.user.id, questionId, isCorrect: false }, include: { question: true }
    })
    if (!entry) throw new Error("Review question not found")
    const attempt = await createPracticeSession(entry.question.subjectId, [questionId])
    const result = await submitQuestionAnswer(attempt, questionId, selectedOption, 0)
    if (!result.ok) throw new Error("Answer could not be saved")
    revalidatePath("/practice/mistakes")
    revalidatePath("/dashboard")
    return { isCorrect: result.isCorrect, correctOption: result.correctOption, explanation: result.explanation }
}
