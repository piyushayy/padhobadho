"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { cookies } from "next/headers"
import { snapshotQuestion, readSnapshot, validOption } from "@/lib/assessment.mjs"
import { DEFAULT_PRACTICE_QUESTIONS } from "@/lib/demo-practice"

export async function createPracticeSession(subjectId: string, questionIds: string[]) {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")
    if (typeof subjectId !== "string" || !Array.isArray(questionIds) || questionIds.length < 1 ||
        questionIds.length > 15 || new Set(questionIds).size !== questionIds.length || questionIds.some(id => typeof id !== "string")) {
        throw new Error("Invalid practice assignment")
    }
    const questions = await prisma.question.findMany({ where: { subjectId, id: { in: questionIds } } })
    const assigned = questionIds.map((id, position) => {
        const q = questions.find(item => item.id === id)
        const snapshot = q && snapshotQuestion(q)
        if (!q || !snapshot) throw new Error("Invalid practice question")
        return { questionId: id, questionSnapshot: snapshot, position }
    })
    return (await prisma.practiceSession.create({
        data: { userId: session.user.id, subjectId, questions: { create: assigned } }
    })).id
}

export async function submitQuestionAnswer(sessionId: string, questionId: string, answerIndex: number, timeSpent: number) {
    const session = await auth()
    if (typeof sessionId !== "string" || typeof questionId !== "string" || !Number.isInteger(timeSpent) || timeSpent < 0 || timeSpent > 86400) {
        throw new Error("Invalid answer")
    }
    if (!session?.user?.id) {
        const jar = await cookies()
        const attempts = Math.max(0, Number.parseInt(jar.get("pb_guest_attempts")?.value ?? "0", 10) || 0)
        if (attempts >= 5) return { ok: false as const, limitReached: true }
        let q = DEFAULT_PRACTICE_QUESTIONS.find(item => item.id === questionId)
        if (!q) {
            const found = await prisma.question.findUnique({ where: { id: questionId } })
            if (!found) throw new Error("Question not found")
            const snap = snapshotQuestion(found)
            if (!snap || !validOption(snap.options, answerIndex)) throw new Error("Invalid answer")
            q = { id: found.id, ...snap, explanation: snap.explanation ?? "" }
        }
        if (!validOption(q.options, answerIndex)) throw new Error("Invalid answer")
        jar.set("pb_guest_attempts", String(attempts + 1), { path: "/", maxAge: 30 * 86400, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" })
        // shortcut: cookie-based preview quota, not a security or billing boundary; use shared anonymous tokens if abuse becomes measurable.
        return { ok: true as const, isCorrect: answerIndex === q.correctOption, correctOption: q.correctOption,
            explanation: q.explanation, limitReached: attempts + 1 >= 5, xpEarned: 0 }
    }

    const userId = session.user.id
    return prisma.$transaction(async tx => {
        const users = await tx.$queryRaw<{id:string}[]>`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
        if (!users.length) throw new Error("Unauthorized")
        const attempt = await tx.practiceSession.findFirst({
            where: { id: sessionId, userId },
            include: { questions: true }
        })
        if (!attempt) throw new Error("Practice session not found")
        const row = attempt.questions.find(q => q.questionId === questionId)
        const question = readSnapshot(row?.questionSnapshot)
        if (!row || !question || !validOption(question.options, answerIndex)) throw new Error("Invalid assigned question")
        if (row.userAnswer !== null) {
            return { ok: true as const, isCorrect: row.userAnswer === question.correctOption, correctOption: question.correctOption,
                explanation: question.explanation, submittedAnswer: row.userAnswer, xpEarned: 0, limitReached: false }
        }
        if (!attempt.subjectId || attempt.completed) throw new Error("Practice session closed")
        const correct = question.correctOption === answerIndex
        await tx.sessionQuestion.update({ where: { id: row.id }, data: { userAnswer: answerIndex, isCorrect: correct, timeSpent, answeredAt: new Date() } })
        const previous = await tx.userQuestionHistory.findUnique({ where: { userId_questionId: { userId, questionId } } })
        await tx.userQuestionHistory.upsert({
            where: { userId_questionId: { userId, questionId } },
            update: { isCorrect: correct, lastAttempted: new Date(), occurrences: { increment: 1 } },
            create: { userId, questionId, isCorrect: correct }
        })
        const stats = await tx.userPerformanceSummary.upsert({
            where: { userId_subjectId: { userId, subjectId: attempt.subjectId } },
            update: { totalAttempted: { increment: 1 }, totalCorrect: { increment: correct ? 1 : 0 } },
            create: { userId, subjectId: attempt.subjectId, totalAttempted: 1, totalCorrect: correct ? 1 : 0, totalAccuracy: correct ? 100 : 0 }
        })
        await tx.userPerformanceSummary.update({ where: { id: stats.id }, data: { totalAccuracy: 100 * stats.totalCorrect / stats.totalAttempted } })
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } })
        const xpEarned = previous ? 0 : correct ? 25 : 10
        const now = new Date()
        const day = (d: Date) => new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10)
        const today = day(now)
        const yesterday = day(new Date(now.getTime() - 86400000))
        const lastDay = user.lastActiveDate && day(user.lastActiveDate)
        const currentStreak = lastDay === today ? Math.max(1, user.currentStreak) : lastDay === yesterday ? user.currentStreak + 1 : 1
        await tx.user.update({ where: { id: userId }, data: { xp: { increment: xpEarned }, level: Math.floor((user.xp + xpEarned) / 1000) + 1,
            currentStreak, longestStreak: Math.max(currentStreak, user.longestStreak), lastActiveDate: now } })
        await tx.practiceSession.update({ where: { id: attempt.id }, data: { score: { increment: correct ? 1 : 0 },
            completed: attempt.questions.every(q => q.id === row.id || q.userAnswer !== null) } })
        return { ok: true as const, isCorrect: correct, correctOption: question.correctOption, explanation: question.explanation,
            submittedAnswer: answerIndex, xpEarned, limitReached: false }
    })
}

