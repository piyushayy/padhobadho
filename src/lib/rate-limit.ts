import { createHmac } from "node:crypto"
import { prisma } from "@/lib/prisma"

export async function rateLimit(key: string, config = { windowMs: 60_000, max: 5 }) {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
    if (!secret) throw new Error("Authentication secret missing")
    const hash = createHmac("sha256", secret).update(key).digest("hex")
    const window = new Date(Math.floor(Date.now() / config.windowMs) * config.windowMs)
    const bucket = await prisma.rateLimitBucket.upsert({
        where: { key_window: { key: hash, window } },
        update: { count: { increment: 1 } },
        create: { key: hash, window }
    })
    // shortcut: opportunistic expiration; schedule a cleanup job at higher traffic.
    if (Math.random() < 0.01) await prisma.rateLimitBucket.deleteMany({ where: { window: { lt: new Date(Date.now() - 86400000) } } })
    return { success: bucket.count <= config.max }
}

