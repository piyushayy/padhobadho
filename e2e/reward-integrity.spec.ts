import { test, expect } from "@playwright/test"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { randomUUID } from "node:crypto"
import { assertDisposableDatabase } from "./disposable-db"

test.skip(process.env.E2E_TEST_DATABASE !== "1", "Requires a disposable test database")

test("daily challenge and weekly reward persist across reload without duplicate XP", async ({ page }) => {
    assertDisposableDatabase()
    const db = new PrismaClient()
    const key = randomUUID()
    const password = "Fixture-password-only-2026!"
    let userId = "", examId = "", topicId = "", subjectId = ""
    try {
        subjectId = (await db.subject.create({ data: { name: "Reward fixture " + key } })).id
        topicId = (await db.topic.create({ data: { name: "Arithmetic", subjectId } })).id
        examId = (await db.exam.create({ data: { name: "Reward fixture " + key, code: "FIXTURE-" + key, subjects: { connect: { id: subjectId } } } })).id
        const question = await db.question.create({ data: { content: "What is eight plus two?", options: ["Ten", "Eleven", "Twelve", "Thirteen"], correctOption: 0, subjectId, topicId } })
        const user = await db.user.create({ data: { name: "Reward fixture", email: "reward-" + key + "@example.test", password: await bcrypt.hash(password, 12), onboardingCompleted: true, targetExamId: examId } })
        userId = user.id
        await page.goto("/auth/sign-in")
        await page.locator('input[name="email"]').fill(user.email!)
        await page.locator('input[name="password"]').fill(password)
        await page.getByRole("button", { name: "Login" }).click()
        await expect(page).toHaveURL(/\/dashboard/)
        await page.goto("/practice/daily")
        await expect(page.getByText(question.content, { exact: true })).toBeVisible()
        await page.getByRole("button", { name: /\bTen\b/ }).click()
        await page.getByRole("button", { name: "Submit Answer" }).click()
        await expect(page.getByText("Challenge Solved!")).toBeVisible()
        expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).xp).toBe(50)
        await page.reload()
        await expect(page.getByText("Challenge Solved!")).toBeVisible()
        await expect(page.getByRole("button", { name: "Submit Answer" })).toHaveCount(0)
        expect(await db.dailyChallengeAttempt.count({ where: { userId } })).toBe(1)

        // Fill the remaining 49 distinct questions with synthetic graded activity.
        await db.question.createMany({ data: Array.from({ length: 49 }, (_, i) => ({ content: "Synthetic practice item " + i, options: ["One", "Two", "Three", "Four"], correctOption: 0, subjectId, topicId })) })
        const extra = await db.question.findMany({ where: { topicId, id: { not: question.id } }, select: { id: true } })
        await db.practiceSession.create({ data: { userId, subjectId, completed: true, score: extra.length, questions: { create: extra.map(q => ({ questionId: q.id, userAnswer: 0, isCorrect: true, answeredAt: new Date() })) } } })
        await page.goto("/dashboard")
        const claim = page.getByRole("button", { name: "Claim +250 XP Bonus" })
        await expect(claim).toBeVisible()
        await claim.click()
        await expect(page.getByText(/Bonus Claimed/)).toBeVisible()
        expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).xp).toBe(300)
        expect(await db.rewardEvent.count({ where: { userId } })).toBe(1)
        await page.reload()
        await expect(page.getByText(/Bonus Claimed/)).toBeVisible()
        await expect(claim).toHaveCount(0)
        expect((await db.user.findUniqueOrThrow({ where: { id: userId } })).xp).toBe(300)
    } finally {
        if (userId) {
            await db.sessionQuestion.deleteMany({ where: { practiceSession: { userId } } })
            await db.userQuestionHistory.deleteMany({ where: { userId } })
            await db.userPerformanceSummary.deleteMany({ where: { userId } })
            await db.dailyChallengeAttempt.deleteMany({ where: { userId } })
            await db.rewardEvent.deleteMany({ where: { userId } })
            await db.practiceSession.deleteMany({ where: { userId } })
            await db.user.delete({ where: { id: userId } })
        }
        if (examId) await db.exam.delete({ where: { id: examId } })
        if (topicId) {
            await db.question.deleteMany({ where: { topicId } })
            await db.topic.delete({ where: { id: topicId } })
        }
        if (subjectId) await db.subject.delete({ where: { id: subjectId } })
        await db.$disconnect()
    }
})
