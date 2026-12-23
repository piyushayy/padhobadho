"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { gradePaper, readSnapshot, snapshotQuestion, timeRemaining, validOption } from "@/lib/assessment.mjs"
import { Prisma } from "@prisma/client"

const DURATION = 45 * 60

async function requireStudent() {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")
    return session.user.id
}

async function lockStudent(tx: Prisma.TransactionClient, userId: string) {
    const users = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
    if (!users.length) throw new Error("Unauthorized")
}

export async function initMockSession(subjectId: string) {
    const userId = await requireStudent()
    if (typeof subjectId !== "string" || !subjectId) throw new Error("Invalid subject")

    return prisma.$transaction(async tx => {
        await lockStudent(tx, userId)
        let attempt = await tx.mockSession.findFirst({
            where: { userId, subjectId, completed: false, questions: { some: { position: { not: null } } } },
            include: { questions: { orderBy: { position: "asc" } } },
            orderBy: { startTime: "desc" }
        })

        if (!attempt) {
            // shortcut: generic subject drill, replace timing/marking with reviewed exam blueprints before claiming an official simulation.
            const candidates = await tx.question.findMany({
                where: { subjectId },
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                take: 80
            })
            const assigned = candidates.flatMap(question => {
                const snapshot = snapshotQuestion(question)
                return snapshot ? [{ questionId: question.id, questionSnapshot: snapshot }] : []
            }).slice(0, 40)
            if (!assigned.length) throw new Error("No valid questions available")
            attempt = await tx.mockSession.create({
                data: {
                    userId, subjectId, durationSeconds: DURATION,
                    correctMark: 5, incorrectMark: -1,
                    questions: { create: assigned.map((item, position) => ({ ...item, position })) }
                },
                include: { questions: { orderBy: { position: "asc" } } }
            })
        }

        const questions = attempt.questions.map(row => {
            const snapshot = readSnapshot(row.questionSnapshot)
            if (!snapshot) throw new Error("Assigned paper is unavailable")
            return {
                id: row.questionId,
                content: snapshot.content,
                options: snapshot.options,
                userAnswer: row.userAnswer,
                markedForReview: row.markedForReview
            }
        })
        return {
            sessionId: attempt.id,
            questions,
            deadline: attempt.startTime.getTime() + attempt.durationSeconds * 1000,
            serverNow: Date.now(),
            correctMark: attempt.correctMark,
            incorrectMark: attempt.incorrectMark
        }
    })
}

export async function recordMockAnswer(sessionId: string, questionId: string, answerIndex: number | null, markedForReview: boolean) {
    const userId = await requireStudent()
    if (typeof sessionId !== "string" || typeof questionId !== "string" || typeof markedForReview !== "boolean") {
        throw new Error("Invalid answer")
    }
    return prisma.$transaction(async tx => {
        await lockStudent(tx, userId)
        const attempt = await tx.mockSession.findFirst({ where: { id: sessionId, userId, completed: false } })
        if (!attempt || !timeRemaining(attempt.startTime, attempt.durationSeconds)) throw new Error("Attempt is closed")
        const row = await tx.sessionQuestion.findFirst({
            where: { mockSessionId: attempt.id, questionId, position: { not: null } }
        })
        const question = readSnapshot(row?.questionSnapshot)
        if (!row || !question || (answerIndex !== null && !validOption(question.options, answerIndex))) {
            throw new Error("Question or answer does not belong to this attempt")
        }
        await tx.sessionQuestion.update({
            where: { id: row.id },
            data: { userAnswer: answerIndex, markedForReview, answeredAt: answerIndex === null ? null : new Date() }
        })
        return { success: true }
    })
}

export async function submitMockTest(sessionId: string) {
    const userId = await requireStudent()
    if (typeof sessionId !== "string" || !sessionId) throw new Error("Invalid attempt")

    const result = await prisma.$transaction(async tx => {
        await lockStudent(tx, userId)
        const attempt = await tx.mockSession.findFirst({
            where: { id: sessionId, userId },
            include: { questions: { orderBy: { position: "asc" } } }
        })
        if (!attempt) throw new Error("Attempt not found")
        if (attempt.completed) return { sessionId: attempt.id, score: attempt.score }
        if (!attempt.questions.length) throw new Error("No assigned paper found")

        const grade = gradePaper(attempt.questions, attempt.correctMark, attempt.incorrectMark)
        for (const row of attempt.questions) {
            const question = readSnapshot(row.questionSnapshot)!
            const isCorrect = row.userAnswer === null ? null : row.userAnswer === question.correctOption
            await tx.sessionQuestion.update({ where: { id: row.id }, data: { isCorrect } })
            if (isCorrect === null) continue
            await tx.userQuestionHistory.upsert({
                where: { userId_questionId: { userId, questionId: row.questionId } },
                update: { isCorrect, lastAttempted: new Date(), occurrences: { increment: 1 } },
                create: { userId, questionId: row.questionId, isCorrect }
            })
        }

        if (grade.attempted) {
            const summary = await tx.userPerformanceSummary.upsert({
                where: { userId_subjectId: { userId, subjectId: attempt.subjectId } },
                update: {
                    totalAttempted: { increment: grade.attempted },
                    totalCorrect: { increment: grade.correct }
                },
                create: { userId, subjectId: attempt.subjectId, totalAttempted: grade.attempted,
                    totalCorrect: grade.correct, totalAccuracy: grade.accuracy }
            })
            await tx.userPerformanceSummary.update({
                where: { id: summary.id },
                data: { totalAccuracy: 100 * summary.totalCorrect / summary.totalAttempted }
            })
        }
        await tx.mockSession.update({
            where: { id: attempt.id },
            data: { score: grade.score, accuracy: grade.accuracy, completed: true, endTime: new Date(),
                timeSpent: attempt.durationSeconds - timeRemaining(attempt.startTime, attempt.durationSeconds) }
        })
        return { sessionId: attempt.id, score: grade.score }
    }, { timeout: 30000 })

    revalidatePath("/dashboard")
    try {
        const { checkAndAwardAchievements } = await import("./achievements")
        await checkAndAwardAchievements(userId)
    } catch (error) {
        console.error("Achievement check failed after submitted mock", error)
    }
    return result
}

