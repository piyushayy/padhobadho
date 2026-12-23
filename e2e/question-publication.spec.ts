import { test, expect } from "@playwright/test"
import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { randomUUID } from "node:crypto"
import { assertDisposableDatabase } from "./disposable-db"

test.skip(process.env.E2E_TEST_DATABASE !== "1", "Requires a disposable test database")

test("question import previews, records approval, rejects duplicates and restricts access", async ({ page }) => {
    assertDisposableDatabase()
    const db = new PrismaClient()
    const key = randomUUID()
    const password = "Fixture-password-only-2026!"
    const subjectName = "Import fixture " + key
    const question = "What is three plus five?"
    const sourceUrl = "https://example.invalid/original"
    const permission = "Synthetic test authored for CI"
    const users: string[] = []
    let subjectId = ""
    let topicId = ""
    async function login(email: string) {
        await page.context().clearCookies()
        await page.goto("/auth/sign-in")
        await page.locator('input[name="email"]').fill(email)
        await page.locator('input[name="password"]').fill(password)
        await page.getByRole("button", { name: "Login" }).click()
        await expect(page).toHaveURL(/\/dashboard/)
    }
    try {
        const subject = await db.subject.create({ data: { name: subjectName } })
        subjectId = subject.id
        topicId = (await db.topic.create({ data: { name: "Arithmetic", subjectId } })).id
        const hashed = await bcrypt.hash(password, 12)
        const admin = await db.user.create({ data: { email: "admin-" + key + "@example.test", name: "Fixture admin", password: hashed, role: "ADMIN", onboardingCompleted: true } })
        users.push(admin.id)
        const student = await db.user.create({ data: { email: "student-" + key + "@example.test", name: "Fixture student", password: hashed, onboardingCompleted: true } })
        users.push(student.id)
        await login(admin.email!)
        await page.goto("/admin/questions/bulk-upload")
        const csv = [
            "subject,topic,difficulty,question,option1,option2,option3,option4,correctOption,explanation,sourceUrl,sourcePermission",
            [subjectName, "Arithmetic", "EASY", question, "8", "9", "10", "11", "A", "Three plus five equals eight.", sourceUrl, permission].join(","),
        ].join("\n")
        await page.getByLabel("CSV file").setInputFiles({ name: "fixture.csv", mimeType: "text/csv", buffer: Buffer.from(csv) })
        await page.getByRole("button", { name: "Preview questions" }).click()
        await expect(page.getByText(question, { exact: true })).toBeVisible()
        expect(await db.question.count({ where: { topicId } })).toBe(0)
        const publish = page.getByRole("button", { name: "Publish approved questions" })
        await expect(publish).toBeDisabled()
        await page.getByRole("checkbox").check()
        await publish.click()
        await expect(page.getByText("1 questions imported", { exact: true })).toBeVisible()
        const published = await db.question.findFirstOrThrow({ where: { topicId } })
        expect(published.sourceUrl).toBe(sourceUrl)
        expect(published.sourcePermission).toBe(permission)
        expect(published.reviewedById).toBe(admin.id)
        expect(published.reviewedAt).not.toBeNull()
        expect(published.correctOption).toBe(0)
        await page.getByRole("button", { name: "Preview questions" }).click()
        await expect(page.getByText(/Duplicate question skipped/)).toBeVisible()
        await expect(publish).toHaveCount(0)
        expect(await db.question.count({ where: { topicId } })).toBe(1)

        await login(student.email!)
        await page.goto("/admin/questions/bulk-upload")
        await expect(page).toHaveURL(/\/dashboard/)
        await expect(page.getByRole("heading", { name: "Question Import" })).toHaveCount(0)
    } finally {
        if (topicId) {
            await db.question.deleteMany({ where: { topicId } })
            await db.topic.delete({ where: { id: topicId } })
        }
        if (subjectId) await db.subject.delete({ where: { id: subjectId } })
        if (users.length) await db.user.deleteMany({ where: { id: { in: users } } })
        await db.$disconnect()
    }
})
