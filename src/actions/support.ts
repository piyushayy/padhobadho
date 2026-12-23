"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { rateLimit } from "@/lib/rate-limit"

export async function submitTicket(data: {
    type: "BUG" | "FEATURE" | "GENERAL" | "CONTENT_ERROR" | "OTHER",
    message: string
}) {
    const session = await auth()
    if (!session?.user?.id) throw new Error("Unauthorized")

    const input = z.object({ type: z.enum(["BUG", "FEATURE", "GENERAL", "CONTENT_ERROR", "OTHER"]), message: z.string().trim().min(3).max(4000) }).parse(data)
    if (!(await rateLimit("support:" + session.user.id, { windowMs: 60000, max: 5 })).success) throw new Error("Please try again later")
    await prisma.feedback.create({
        data: {
            userId: session.user.id,
            message: input.message,
            type: input.type
        }
    })

    return { success: true }
}
