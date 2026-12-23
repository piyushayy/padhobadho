import { test, expect, type Page } from "@playwright/test"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { randomUUID } from "node:crypto"
import { assertDisposableDatabase } from "./disposable-db"

// Explicit opt-in: this test writes fixtures to a disposable database.
test.skip(process.env.E2E_TEST_DATABASE !== "1", "Requires a disposable test database")
test("mock saves across reload, grades assigned paper, and denies other students", async ({ page }) => {
    assertDisposableDatabase()
    const db = new PrismaClient()
    const key = randomUUID()
    const password = "Test-password-only-2026!"
    const users: string[] = []
    let subjectId = ""
    let topicId = ""
    async function login(email: string, target: Page) {
        await target.context().clearCookies()
        await target.goto("/auth/sign-in")
        await target.locator('input[name="email"]').fill(email)
        await target.locator('input[name="password"]').fill(password)
        await target.getByRole("button", { name: "Login" }).click()
        await expect(target).toHaveURL(/\/dashboard/)
    }
    try {
        const subject = await db.subject.create({ data: { name: "E2E-" + key } })
        subjectId = subject.id
        const topic = await db.topic.create({ data: { name: "Fixture", subjectId } })
        topicId = topic.id
        await db.question.create({ data: { content: "What is two plus two?", options: ["4", "5", "6", "7"], correctOption: 0, subjectId, topicId } })
        const hashed = await bcrypt.hash(password, 12)
        const owner = await db.user.create({ data: { email: "owner-"+key+"@example.test", name: "Mock owner", password: hashed, onboardingCompleted: true } })
        users.push(owner.id)
        const other = await db.user.create({ data: { email: "other-"+key+"@example.test", name: "Other student", password: hashed, onboardingCompleted: true } })
        users.push(other.id)
        await login(owner.email!, page)
        await page.goto("/mock-test/" + subjectId)
        const answer = page.getByRole("group", { name: "Answer options" }).getByRole("button").first()
        await answer.click()
        await expect(answer).toHaveAttribute("aria-pressed", "true")
        const attempt = await db.mockSession.findFirstOrThrow({ where: { userId: owner.id, subjectId } })
        await page.reload()
        await expect(answer).toHaveAttribute("aria-pressed", "true")
        expect(await db.mockSession.count({ where: { userId: owner.id, subjectId } })).toBe(1)
        await page.getByRole("button", { name: "Submit test", exact: true }).click()
        await page.getByRole("button", { name: "Confirm submission" }).click()
        await expect(page).toHaveURL(new RegExp("/mock-test/results/" + attempt.id))
        await expect(page.getByRole("heading", { name: "Test results" })).toBeVisible()
        expect((await db.mockSession.findUniqueOrThrow({ where: { id: attempt.id } })).score).toBe(5)
        await login(other.email!, page)
        await page.goto("/mock-test/results/" + attempt.id)
        await expect(page.getByRole("heading", { name: "Test results" })).not.toBeVisible()
        await expect(page.getByText("What is two plus two?")).not.toBeVisible()
    } finally {
        if (users.length) {
            await db.sessionQuestion.deleteMany({ where: { OR: [{ practiceSession: { userId: { in: users } } }, { mockSession: { userId: { in: users } } }] } })
            await db.userQuestionHistory.deleteMany({ where: { userId: { in: users } } })
            await db.userPerformanceSummary.deleteMany({ where: { userId: { in: users } } })
            await db.userAchievement.deleteMany({ where: { userId: { in: users } } })
            await db.mockSession.deleteMany({ where: { userId: { in: users } } })
            await db.practiceSession.deleteMany({ where: { userId: { in: users } } })
            await db.user.deleteMany({ where: { id: { in: users } } })
        }
        if (topicId) { await db.question.deleteMany({ where: { topicId } }); await db.topic.delete({ where: { id: topicId } }) }
        if (subjectId) await db.subject.delete({ where: { id: subjectId } })
        await db.$disconnect()
    }
})
