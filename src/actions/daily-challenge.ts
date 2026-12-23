"use server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { readSnapshot, snapshotQuestion, validOption } from "@/lib/assessment.mjs"

const dateKey = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)

export async function getDailyChallenge() {
    const session = await auth()
    if (!session?.user?.id) return null
    const userId = session.user.id
    const day = dateKey()
    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
        const user = await tx.user.findUnique({ where: { id: userId } })
        if (!user) return null
        let attempt = await tx.dailyChallengeAttempt.findUnique({ where: { userId_day: { userId, day } }, include: { question: { include: { subject: true, topic: true } } } })
        if (!attempt) {
            const where: Prisma.QuestionWhereInput = user.targetExamId ? { subject: { exams: { some: { id: user.targetExamId } } } } : {}
            const count = await tx.question.count({ where })
            if (!count) return null
            const index = Number(day.replaceAll("-", "")) % count
            const list = await tx.question.findMany({ where, orderBy: { id: "asc" }, skip: index, take: Math.min(10, count) })
            const q = list.find(q => snapshotQuestion(q))
            const snapshot = q && snapshotQuestion(q)
            if (!q || !snapshot) return null
            attempt = await tx.dailyChallengeAttempt.create({ data: { userId, day, questionId: q.id, questionSnapshot: snapshot }, include: { question: { include: { subject: true, topic: true } } } })
        }
        const snap = readSnapshot(attempt.questionSnapshot)
        if (!snap) return null
        const completed = attempt.selectedOption !== null
        return { question: { id: attempt.questionId, content: snap.content, options: snap.options,
            difficulty: attempt.question.difficulty, subject: attempt.question.subject.name, topic: attempt.question.topic.name },
            isCompleted: completed, date: day, streak: user.currentStreak, xpBonus: 50,
            result: completed ? { selectedOption: attempt.selectedOption, isCorrect: attempt.selectedOption === snap.correctOption,
                correctOption: snap.correctOption, explanation: snap.explanation } : null }
    })
}

export async function submitDailyAnswer(questionId: string, selectedOption: number, _timeSpentSeconds: number) {
    const session = await auth()
    if (!session?.user?.id) return { error: "Unauthorized" }
    const userId = session.user.id
    const day = dateKey()
    const result = await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
        const attempt = await tx.dailyChallengeAttempt.findUnique({ where: { userId_day: { userId, day } }, include: { question: true } })
        const snap = readSnapshot(attempt?.questionSnapshot)
        if (!attempt || attempt.questionId !== questionId || !snap || !validOption(snap.options, selectedOption)) return { error: "Invalid challenge. Refresh to try again." }
        if (attempt.selectedOption !== null) return { error: "Already answered today. Refresh to see your result." }
        const now = new Date()
        const isCorrect = selectedOption === snap.correctOption
        await tx.dailyChallengeAttempt.update({ where: { userId_day: { userId, day } }, data: { selectedOption, answeredAt: now } })
        await tx.practiceSession.create({ data: { userId, subjectId: attempt.question.subjectId, completed: true, score: isCorrect ? 1 : 0,
            questions: { create: { questionId, questionSnapshot: snap, userAnswer: selectedOption, isCorrect, answeredAt: now, position: 0 } } } })
        await tx.userQuestionHistory.upsert({ where: { userId_questionId: { userId, questionId } },
            update: { isCorrect, lastAttempted: now, occurrences: { increment: 1 } }, create: { userId, questionId, isCorrect } })
        const stats = await tx.userPerformanceSummary.upsert({ where: { userId_subjectId: { userId, subjectId: attempt.question.subjectId } },
            update: { totalAttempted: { increment: 1 }, totalCorrect: { increment: isCorrect ? 1 : 0 } },
            create: { userId, subjectId: attempt.question.subjectId, totalAttempted: 1, totalCorrect: isCorrect ? 1 : 0 } })
        await tx.userPerformanceSummary.update({ where: { id: stats.id }, data: { totalAccuracy: 100 * stats.totalCorrect / stats.totalAttempted } })
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } })
        const xp = isCorrect ? 50 : 0
        const yesterday = new Date(Date.now() + 330 * 60000 - 86400000).toISOString().slice(0,10)
        const last = user.lastActiveDate && new Date(user.lastActiveDate.getTime() + 330 * 60000).toISOString().slice(0,10)
        const streak = last === day ? Math.max(1, user.currentStreak) : last === yesterday ? user.currentStreak + 1 : 1
        await tx.user.update({ where: { id: userId }, data: { xp: { increment: xp }, level: Math.floor((user.xp + xp)/1000)+1, currentStreak: streak, longestStreak: Math.max(streak,user.longestStreak), lastActiveDate: now } })
        return { isCorrect, selectedOption, correctOption: snap.correctOption, explanation: snap.explanation }
    })
    revalidatePath("/dashboard")
    return result
}
