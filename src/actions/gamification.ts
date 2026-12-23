"use server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"

export interface StreakFreezeStatus { available: number; equipped: boolean; usedThisWeek: boolean; lastUsedDate?: string | null }
export interface WeeklyQuestStatus { target: number; solvedThisWeek: number; progressPercent: number; isCompleted: boolean; isClaimed: boolean; bonusXp: number }

const target = 50
const bonusXp = 250
const dayKey = (d: Date) => new Date(d.getTime() + 330 * 60000).toISOString().slice(0,10)
function monday() {
    const now = new Date(Date.now() + 330 * 60000)
    now.setUTCDate(now.getUTCDate() - (now.getUTCDay() + 6) % 7)
    now.setUTCHours(0,0,0,0)
    return new Date(now.getTime() - 330 * 60000)
}
function activityWhere(userId: string, since: Date): Prisma.SessionQuestionWhereInput {
    return { isCorrect: { not: null }, OR: [{ practiceSession: { userId } }, { mockSession: { userId, completed: true } }],
        AND: [{ OR: [{ answeredAt: { gte: since } }, { answeredAt: null, createdAt: { gte: since } }] }] }
}
async function progress(tx: Prisma.TransactionClient, userId: string, start: Date): Promise<WeeklyQuestStatus> {
    const [rows, claim] = await Promise.all([
        tx.sessionQuestion.findMany({ where: activityWhere(userId, start), distinct: ["questionId"], select: { questionId: true }, take: target }),
        tx.rewardEvent.findUnique({ where: { userId_key: { userId, key: "weekly:" + dayKey(start) } } })
    ])
    const solvedThisWeek = rows.length
    return { target, bonusXp, solvedThisWeek, progressPercent: Math.round(solvedThisWeek / target * 100), isCompleted: solvedThisWeek >= target, isClaimed: !!claim }
}
export async function getWeeklyQuestProgress(): Promise<WeeklyQuestStatus> {
    const userId = (await auth())?.user?.id
    if (!userId) return { target, bonusXp, solvedThisWeek: 0, progressPercent: 0, isCompleted: false, isClaimed: false }
    return progress(prisma, userId, monday())
}
export async function claimWeeklyQuestBonus() {
    const userId = (await auth())?.user?.id
    if (!userId) return { success: false, message: "Sign in first.", xpAwarded: 0 }
    const result = await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
        const start = monday()
        const quest = await progress(tx, userId, start)
        if (!quest.isCompleted || quest.isClaimed) return { success: false, message: quest.isClaimed ? "Already claimed." : "Complete 50 distinct questions first.", xpAwarded: 0 }
        await tx.rewardEvent.create({ data: { userId, key: "weekly:" + dayKey(start), xp: bonusXp } })
        const user = await tx.user.findUniqueOrThrow({ where: { id: userId } })
        await tx.user.update({ where: { id: userId }, data: { xp: { increment: bonusXp }, level: Math.floor((user.xp + bonusXp)/1000)+1 } })
        return { success: true, message: "Weekly quest reward claimed.", xpAwarded: bonusXp }
    })
    revalidatePath("/dashboard")
    return result
}
export async function getStreakFreezeStatus(): Promise<StreakFreezeStatus> {
    return { available: 0, equipped: false, usedThisWeek: false }
}
export async function spendStreakFreeze() { return { success: false, message: "Streak freeze is not available." } }

export async function getUserActivityHeatmap(_userId?: string): Promise<Record<string, number>> {
    const userId = (await auth())?.user?.id
    const map: Record<string, number> = {}
    const now = new Date()
    for (let i=112; i>=0; i--) map[dayKey(new Date(now.getTime() - i*86400000))] = 0
    if (!userId) return map
    const rows = await prisma.sessionQuestion.findMany({ where: activityWhere(userId, new Date(now.getTime()-113*86400000)), select: { answeredAt: true, createdAt: true } })
    for (const row of rows) {
        const key = dayKey(row.answeredAt ?? row.createdAt)
        if (key in map) map[key]++
    }
    return map
}
