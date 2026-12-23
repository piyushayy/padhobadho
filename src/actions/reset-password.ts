"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import bcrypt from "bcryptjs"
import { sendEmail } from "@/lib/mail"
import { rateLimit } from "@/lib/rate-limit"
import { newResetToken, hashResetToken } from "@/lib/verification.mjs"

const Password = z.string().min(12).refine(value => Buffer.byteLength(value, "utf8") <= 72)
const Email = z.string().trim().toLowerCase().email().max(254)

export async function forgotPassword(formData: FormData) {
    const input = Email.safeParse(formData.get("email"))
    if (!input.success) return { error: "Invalid email address" }
    const email = input.data
    const response = { success: "If an account exists, reset instructions will be sent." }
    if (!(await rateLimit("reset-request:" + email, { windowMs: 3600000, max: 3 })).success) return response
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.password) return response

    const token = newResetToken()
    const hash = hashResetToken(token)
    await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`
        await tx.verificationToken.deleteMany({ where: { identifier: email, type: "PASSWORD_RESET" } })
        await tx.verificationToken.create({ data: { identifier: email, token: hash, type: "PASSWORD_RESET", expires: new Date(Date.now() + 3600000) } })
    })
    const origin = process.env.NEXTAUTH_URL || process.env.AUTH_URL || "https://www.padhobadho.in"
    const resetLink = new URL("/auth/new-password", origin)
    resetLink.searchParams.set("token", token)
    const mail = await sendEmail({ to: email, subject: "Reset your PadhoBadho password",
        html: `<p>Use this link to reset your password within one hour:</p><p><a href="${resetLink.href}">Reset password</a></p><p>Ignore this if you did not request it.</p>` })
    if (!mail.success) await prisma.verificationToken.deleteMany({ where: { token: hash, type: "PASSWORD_RESET" } })
    return response
}

export async function resetPassword(formData: FormData) {
    const password = Password.safeParse(formData.get("password"))
    const token = z.string().regex(/^[a-f0-9]{64}$/).safeParse(formData.get("token"))
    if (!password.success || !token.success) return { error: "Invalid link or password. Use at least 12 characters." }
    const hash = hashResetToken(token.data)
    const hashedPassword = await bcrypt.hash(password.data, 12)
    return prisma.$transaction(async tx => {
        const record = await tx.verificationToken.findFirst({ where: { token: hash, type: "PASSWORD_RESET", expires: { gt: new Date() } } })
        if (!record) return { error: "Invalid or expired reset link" }
        await tx.$queryRaw`SELECT id FROM "User" WHERE email = ${record.identifier} FOR UPDATE`
        const deleted = await tx.verificationToken.deleteMany({ where: { token: hash, type: "PASSWORD_RESET", expires: { gt: new Date() } } })
        if (deleted.count !== 1) return { error: "Invalid or expired reset link" }
        await tx.user.update({ where: { email: record.identifier }, data: { password: hashedPassword, sessionVersion: { increment: 1 } } })
        await tx.verificationToken.deleteMany({ where: { identifier: record.identifier, type: "PASSWORD_RESET" } })
        return { success: "Password updated successfully." }
    })
}

