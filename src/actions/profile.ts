"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

export async function updateTargetExam(examId: string) {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")

    await prisma.user.update({
        where: { id: session.user.id },
        data: { targetExamId: examId }
    })

    revalidatePath("/dashboard")
    revalidatePath("/practice")
    revalidatePath("/mock-test")

    return { success: true }
}

export async function getAvailableExams() {
    const session = await auth()
    if (!session) throw new Error("Unauthorized")

    return prisma.exam.findMany({
        orderBy: { code: "asc" }
    })
}
export async function updateProfile(data: {
    name: string
    stream: string
    targetUniversity: string
    targetCourse: string
    dailyGoal: number
}) {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")

    const input = z.object({ name: z.string().trim().min(2).max(100), stream: z.string().max(100), targetUniversity: z.string().max(150), targetCourse: z.string().max(150), dailyGoal: z.number().int().min(1).max(500) }).parse(data)
    await prisma.user.update({
        where: { id: session.user.id },
        data: {
            name: input.name,
            stream: input.stream,
            targetUniversity: input.targetUniversity,
            targetCourse: input.targetCourse,
            dailyGoal: input.dailyGoal
        }
    })

    revalidatePath("/dashboard")
    revalidatePath("/profile/settings")
    return { success: true }
}

export async function resetProgress() {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")

    const userId = session.user.id

    await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`
        await tx.userQuestionHistory.deleteMany({ where: { userId } })
        await tx.sessionQuestion.deleteMany({ where: { OR: [{ practiceSession: { userId } }, { mockSession: { userId } }] } })
        await tx.mockSession.deleteMany({ where: { userId } })
        await tx.practiceSession.deleteMany({ where: { userId } })
        await tx.userPerformanceSummary.deleteMany({ where: { userId } })
        await tx.userAchievement.deleteMany({ where: { userId } })
        await tx.rewardEvent.deleteMany({ where: { userId } })
        await tx.dailyChallengeAttempt.deleteMany({ where: { userId } })
        await tx.user.update({ where: { id: userId }, data: { xp: 0, level: 1, currentStreak: 0, longestStreak: 0, lastActiveDate: null } })
    })

    revalidatePath("/dashboard")
    return { success: true }
}
