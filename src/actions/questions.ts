"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { Difficulty } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { auth } from "@/auth"

const QuestionSchema = z.object({
    subjectId: z.string().min(1, "Subject is required"),
    topicId: z.string().min(1, "Topic is required"),
    difficulty: z.nativeEnum(Difficulty),
    content: z.string().trim().min(10, "Question content is too short").max(20_000),
    explanation: z.string().max(30_000).optional(),
    options: z.array(z.string().trim().min(1).max(10_000)).length(4, "Four options required"),
    correctOption: z.enum(["0", "1", "2", "3"]).transform(Number),
}).refine(d => d.correctOption < d.options.length && new Set(d.options.map(o => o.toLowerCase())).size === 4, { message: "Provide nonempty options and a valid answer" })

export async function createQuestion(formData: FormData) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
        return { error: "Unauthorized" }
    }

    // Parse Options
    const options = [
        formData.get("option_0") as string,
        formData.get("option_1") as string,
        formData.get("option_2") as string,
        formData.get("option_3") as string,
    ]

    const rawData = {
        subjectId: formData.get("subjectId"),
        topicId: formData.get("topicId"),
        difficulty: formData.get("difficulty"),
        content: formData.get("content"),
        explanation: formData.get("explanation") ?? undefined,
        correctOption: formData.get("correctOption"),
        options,
    }

    const validated = QuestionSchema.safeParse(rawData)

    if (!validated.success) {
        return { error: "Invalid data", details: validated.error.flatten() }
    }

    const { data } = validated

    try {
        if (!await prisma.topic.findFirst({ where: { id: data.topicId, subjectId: data.subjectId } })) return { error: "Topic must belong to the selected subject." }
        // Check for duplicate
        const existing = await prisma.question.findFirst({
            where: {
                subjectId: data.subjectId,
                topicId: data.topicId,
                content: data.content
            }
        })

        if (existing) {
            return { error: "This question already exists in the selected topic." }
        }

        await prisma.question.create({
            data: {
                ...data,
                options: data.options, // stored as Json
            },
        })

        revalidatePath("/admin/questions")
        return { success: "Question uploaded successfully!" }
    } catch (error) {
        console.error("Upload error:", error)
        return { error: "Failed to save question." }
    }
}

export async function getSubjects() {
    return await prisma.subject.findMany({
        include: { topics: true },
        orderBy: { order: 'asc' }
    })
}
