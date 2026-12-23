"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

export async function submitOnboarding(data: {
    name: string
    age: number
    school: string
    stream?: string
    targetExamCode?: string
}) {
    const session = await auth()
    if (!session?.user?.id) {
        throw new Error("Authentication failed. Please sign in again.")
    }

    const input = z.object({ name: z.string().trim().min(2).max(100), age: z.number().int().min(10).max(100), school: z.string().max(150), stream: z.string().max(100).optional(), targetExamCode: z.string().max(50).optional() }).parse(data)
    try {
        // 1. Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { id: session.user.id }
        })

        // 2. Resolve target exam
        let targetExamId = existingUser?.targetExamId
        if (input.targetExamCode) {
            const foundExam = await prisma.exam.findUnique({
                where: { code: input.targetExamCode },
                select: { id: true }
            })
            if (foundExam) targetExamId = foundExam.id
        }
        if (!targetExamId) {
            const firstExam = await prisma.exam.findFirst({ select: { id: true } })
            targetExamId = firstExam?.id || null
        }

        const commonData = {
            name: input.name,
            age: input.age,
            school: input.school,
            stream: input.stream || null,
            onboardingCompleted: true,
            targetExamId: targetExamId
        }

        if (existingUser) {
            await prisma.user.update({
                where: { id: session.user.id },
                data: commonData
            })
        } else {
            // Social logins might not have created the user in DB yet if the sync lagged
            await prisma.user.create({
                data: {
                    id: session.user.id,
                    email: session.user.email,
                    ...commonData
                }
            })
        }

        console.log(`[ONBOARDING] Success for user: ${session.user.id}`)

        revalidatePath("/")
        revalidatePath("/dashboard")

        return { success: true }
    } catch (error: any) {
        console.error("Submit Onboarding Critical Error:", error)
        throw new Error("Failed to save your profile. Please try again.")
    }
}
