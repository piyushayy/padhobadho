"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { csvRows } from "@/lib/csv-export.mjs"

const QuestionInput = z.object({ content: z.string().trim().min(5).max(20000), options: z.array(z.string().trim().min(1).max(10000)).min(2).max(8), correctOption: z.number().int().min(0), difficulty: z.enum(["EASY", "MEDIUM", "HARD"]), explanation: z.string().max(30000).optional() }).refine(q => q.correctOption < q.options.length && new Set(q.options.map(o => o.toLowerCase())).size === q.options.length)

async function validateQuestion(data: { subjectId: string; topicId: string }) {
    const input = QuestionInput.parse(data)
    const taxonomy = z.object({ subjectId: z.string().min(1), topicId: z.string().min(1) }).parse(data)
    if (!await prisma.topic.findFirst({ where: { id: taxonomy.topicId, subjectId: taxonomy.subjectId } })) throw new Error("Invalid subject/topic")
    return { ...input, ...taxonomy }
}

export async function createQuestionSingle(data: {
    content: string
    options: string[]
    correctOption: number
    explanation?: string
    subjectId: string
    topicId: string
    difficulty: "EASY" | "MEDIUM" | "HARD"
}) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const question = await validateQuestion(data)
    await prisma.question.create({ data: question })

    revalidatePath("/admin/questions")
    return { success: true }
}

export async function updateQuestion(id: string, data: {
    content: string
    options: string[]
    correctOption: number
    explanation?: string
    subjectId: string
    topicId: string
    difficulty: "EASY" | "MEDIUM" | "HARD"
}) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const question = await validateQuestion(data)
    if (await prisma.sessionQuestion.count({ where: { questionId: id } }) || await prisma.dailyChallengeAttempt.count({ where: { questionId: id } }) || await prisma.userQuestionHistory.count({ where: { questionId: id } })) throw new Error("This question has attempt history. Create a corrected version instead.")
    await prisma.question.update({
        where: { id },
        data: { ...question, reviewedAt: null, reviewedById: null }
    })

    revalidatePath("/admin/questions")
    return { success: true }
}

export async function getAdminDashboardData() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const now = new Date()
    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date()
        d.setDate(now.getDate() - i)
        d.setHours(0, 0, 0, 0)
        return d
    }).reverse()

    const growth = await Promise.all(
        last7Days.map(async (date) => {
            const nextDay = new Date(date)
            nextDay.setDate(date.getDate() + 1)

            const count = await prisma.user.count({
                where: {
                    createdAt: {
                        gte: date,
                        lt: nextDay
                    }
                }
            })
            return { date: date.toLocaleDateString('en-US', { weekday: 'short' }), count }
        })
    )

    const completedMocks = await prisma.mockSession.count({ where: { completed: true } })

    const engagement = await prisma.sessionQuestion.count({
        where: {
            isCorrect: { not: null },
            OR: [{ answeredAt: { gte: last7Days[0] } }, { answeredAt: null, createdAt: { gte: last7Days[0] } }]
        }
    })

    return { growth, completedMocks, engagement }
}

export async function exportStudentsCSV() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const students = await prisma.user.findMany({
        where: { role: "STUDENT" },
        select: {
            name: true,
            email: true,
            stream: true,
            targetUniversity: true,
            isPremium: true,
            createdAt: true
        }
    })

    const header = "Name,Email,Stream,Target Uni,Is Elite,Joined At\n"
    const rows = csvRows(students.map(s => [s.name, s.email, s.stream || "N/A", s.targetUniversity || "N/A", s.isPremium, s.createdAt.toISOString()]))

    return header + rows
}

// Initialize standard achievement badges
export async function initAchievements() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const standardAchievements = [
        { name: "The Apprentice", description: "Completed your first practice question.", icon: "Badge" },
        { name: "Bronze Practitioner", description: "Attempted 50 questions.", icon: "MedalBronze" },
        { name: "Silver Scholar", description: "Attempted 250 questions.", icon: "MedalSilver" },
        { name: "Golden Intellectual", description: "Attempted 1000 questions.", icon: "MedalGold" },
        { name: "Diamond Rank", description: "Attempted 2500 questions.", icon: "TrophyDiamond" },
        { name: "Subject Master", description: "Achieve 95%+ accuracy in any subject (min 10 questions).", icon: "Star" },
        { name: "Accuracy Ace", description: "Achieve 100% accuracy in a session (min 5 questions).", icon: "Target" },
        { name: "Mock Finisher", description: "Completed your first full-length mock test.", icon: "Zap" },
        { name: "Centurion", description: "Scored 100% in a mock test.", icon: "TrophyGold" },
        { name: "Elite Elite", description: "Upgraded to North Campus Elite status.", icon: "ShieldCheck" },
        { name: "Streak Starter", description: "Maintained a 3-day study streak.", icon: "Zap" },
    ]

    for (const a of standardAchievements) {
        await prisma.achievement.upsert({
            where: { name: a.name },
            update: { description: a.description, icon: a.icon },
            create: a
        })
    }

    return { success: true }
}

export async function initExams() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const exams = [
        { name: "Common University Entrance Test (UG)", code: "CUET-UG", description: "UG Admissions for Central Universities" },
        { name: "Common Admission Test", code: "CAT", description: "Premier MBA Entrance Exam" },
        { name: "Graduate Aptitude Test in Engineering", code: "GATE", description: "Masters & PSU Admissions for Engineers" },
        { name: "National Defence Academy", code: "NDA", description: "Entry into Armed Forces" },
        { name: "Joint Entrance Examination (Main)", code: "JEE-MAIN", description: "Engineering Admissions for NITs/IIITs" },
        { name: "National Eligibility cum Entrance Test", code: "NEET", description: "Medical Admissions for MBBS/BDS" },
        { name: "SSC Combined Graduate Level", code: "SSC-CGL", description: "Recruitment for Group B and C posts" },
        { name: "Common Law Admission Test", code: "CLAT", description: "Premier Law Admissions" },
        { name: "CUET Post Graduate", code: "CUET-PG", description: "PG Admissions for Central Universities" },
    ]

    for (const e of exams) {
        await prisma.exam.upsert({
            where: { code: e.code },
            update: { name: e.name, description: e.description },
            create: e
        })
    }

    // Link existing subjects to CUET-UG by default
    const cuetExam = await prisma.exam.findUnique({ where: { code: "CUET-UG" } })
    if (cuetExam) {
        const subjects = await prisma.subject.findMany()
        for (const s of subjects) {
            await prisma.subject.update({
                where: { id: s.id },
                data: {
                    exams: {
                        connect: { id: cuetExam.id }
                    }
                }
            })
        }
    }

    return { success: true }
}
export async function uploadResource(data: {
    title: string
    type: string
    url: string
    subjectId: string
    topicId?: string
}) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const url = new URL(data.url)
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Invalid resource URL")
    if (data.topicId && !await prisma.topic.findFirst({ where: { id: data.topicId, subjectId: data.subjectId } })) throw new Error("Topic must belong to subject")
    const resource = await prisma.resource.create({
        data: {
            title: data.title,
            type: data.type,
            url: data.url,
            subjectId: data.subjectId,
            topicId: data.topicId
        }
    })

    revalidatePath("/resources")
    revalidatePath("/admin/resources")
    return resource
}

export async function deleteResource(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    await prisma.resource.delete({
        where: { id }
    })

    revalidatePath("/resources")
    revalidatePath("/admin/resources")
    return { success: true }
}
export async function deleteQuestion(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    // Foreign keys protect student history.
    await prisma.question.delete({
        where: { id }
    })

    revalidatePath("/admin/questions")
    return { success: true }
}

export async function deleteSubject(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")
    if (await prisma.practiceSession.count({ where: { subjectId: id } })) throw new Error("Subject has practice history")
    await prisma.subject.delete({ where: { id } })
    revalidatePath("/admin/subjects")
    return { success: true }
}

export async function deleteTopic(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")
    if (await prisma.practiceSession.count({ where: { topicId: id } })) throw new Error("Topic has practice history")
    await prisma.topic.delete({ where: { id } })
    revalidatePath("/admin/subjects")
    return { success: true }
}

export async function createSubject(data: { name: string, description?: string, courseIds?: string[] }) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const subject = await prisma.subject.create({
        data: {
            name: data.name,
            description: data.description,
            courses: {
                connect: data.courseIds?.map(id => ({ id })) || []
            }
        }
    })

    revalidatePath("/admin/subjects")
    return subject
}

export async function createTopic(data: { name: string, subjectId: string }) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const topic = await prisma.topic.create({
        data
    })

    revalidatePath("/admin/subjects")
    return topic
}

export async function deleteUser(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`
        const user = await tx.user.findFirst({ where: { id, role: "STUDENT" }, select: { email: true, _count: { select: { discussions: true, comments: true } } } })
        if (!user) throw new Error("Student not found")
        if (user._count.discussions || user._count.comments) throw new Error("Account has community content. Review and anonymize it before deletion.")
        await tx.sessionQuestion.deleteMany({ where: { OR: [{ practiceSession: { userId: id } }, { mockSession: { userId: id } }] } })
        await tx.userQuestionHistory.deleteMany({ where: { userId: id } })
        await tx.practiceSession.deleteMany({ where: { userId: id } })
        await tx.mockSession.deleteMany({ where: { userId: id } })
        await tx.userPerformanceSummary.deleteMany({ where: { userId: id } })
        await tx.userAchievement.deleteMany({ where: { userId: id } })
        await tx.feedback.deleteMany({ where: { userId: id } })
        if (user.email) await tx.verificationToken.deleteMany({ where: { identifier: user.email } })
        await tx.user.delete({ where: { id } })
    })

    revalidatePath("/admin/students")
    return { success: true }
}

export async function resetUserProgress(id: string) {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`
        if (!await tx.user.findFirst({ where: { id, role: "STUDENT" }, select: { id: true } })) throw new Error("Student not found")
        await tx.userQuestionHistory.deleteMany({ where: { userId: id } })
        await tx.sessionQuestion.deleteMany({ where: { OR: [{ practiceSession: { userId: id } }, { mockSession: { userId: id } }] } })
        await tx.practiceSession.deleteMany({ where: { userId: id } })
        await tx.mockSession.deleteMany({ where: { userId: id } })
        await tx.userPerformanceSummary.deleteMany({ where: { userId: id } })
        await tx.userAchievement.deleteMany({ where: { userId: id } })
        await tx.rewardEvent.deleteMany({ where: { userId: id } })
        await tx.dailyChallengeAttempt.deleteMany({ where: { userId: id } })
        await tx.user.update({ where: { id }, data: { xp: 0, level: 1, currentStreak: 0, longestStreak: 0, lastActiveDate: null } })
    })

    revalidatePath("/admin/students")
    return { success: true }
}

export async function exportSubjectPopularityCSV() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const subjects = await prisma.subject.findMany({
        include: {
            _count: { select: { students: true, questions: true } }
        }
    })

    const header = "Subject,Total Students,Total Questions\n"
    const rows = csvRows(subjects.map(s => [s.name, s._count.students, s._count.questions]))

    return header + rows
}

export async function exportAccuracyAnalyticsCSV() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    const performance = await prisma.userPerformanceSummary.findMany({
        include: {
            subject: true,
            user: { select: { name: true, email: true } }
        }
    })

    const header = "Student,Email,Subject,Accuracy (%)\n"
    const rows = csvRows(performance.map(p => [p.user.name ?? "Anonymous", p.user.email, p.subject.name, p.totalAccuracy.toFixed(2)]))

    return header + rows
}

export async function getFeedback() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    return await prisma.feedback.findMany({
        include: {
            user: {
                select: { name: true, email: true, image: true }
            }
        },
        orderBy: { createdAt: 'desc' }
    })
}

export async function getContactSubmissions() {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") throw new Error("Unauthorized")

    return await prisma.contactSubmission.findMany({
        orderBy: { createdAt: 'desc' }
    })
}
