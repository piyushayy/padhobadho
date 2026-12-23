"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { sendEmail } from "@/lib/mail"
import { rateLimit } from "@/lib/rate-limit"
import { newOtp, hashOtp } from "@/lib/verification.mjs"

const Email = z.string().trim().toLowerCase().email().max(254)
const secret = () => {
    const value = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
    if (!value) throw new Error("Authentication secret missing")
    return value
}

export async function sendOtp(formData: FormData) {
    const input = Email.safeParse(formData.get("identifier"))
    if (!input.success || formData.get("type") !== "EMAIL") return { error: "Only email verification is currently supported." }
    const email = input.data
    if (!(await rateLimit("otp-send:" + email, { windowMs: 600000, max: 3 })).success) return { error: "Try again later." }
    const response = { success: "If an account exists, a verification code will be sent." }
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return response
    const token = newOtp()
    const hash = hashOtp(email, token, secret())
    await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id} FOR UPDATE`
        await tx.verificationToken.deleteMany({ where: { identifier: email, type: "EMAIL" } })
        await tx.verificationToken.create({ data: { identifier: email, token: hash, expires: new Date(Date.now() + 600000), type: "EMAIL" } })
    })
    const mail = await sendEmail({ to: email, subject: "Your PadhoBadho verification code", html: `<p>Your verification code is <strong>${token}</strong>. It expires in ten minutes.</p>` })
    if (!mail.success) await prisma.verificationToken.deleteMany({ where: { token: hash, type: "EMAIL" } })
    return response
}

export async function verifyOtp(formData: FormData) {
    const input = Email.safeParse(formData.get("identifier"))
    const token = z.string().regex(/^\d{6}$/).safeParse(formData.get("token"))
    if (!input.success || !token.success || formData.get("type") !== "EMAIL") return { error: "Invalid verification code." }
    const email = input.data
    if (!(await rateLimit("otp-check:" + email, { windowMs: 600000, max: 5 })).success) return { error: "Try again later." }
    return prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE email = ${email} FOR UPDATE`
        const removed = await tx.verificationToken.deleteMany({ where: {
            identifier: email, token: hashOtp(email, token.data, secret()), type: "EMAIL", expires: { gt: new Date() }
        } })
        if (removed.count !== 1) return { error: "Invalid or expired verification code." }
        await tx.user.update({ where: { email }, data: { emailVerified: new Date() } })
        return { success: "Email verified." }
    })
}

