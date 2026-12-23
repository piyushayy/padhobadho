"use server"

import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

import { signIn } from "@/auth"
import { AuthError } from "next-auth"
import { rateLimit } from "@/lib/rate-limit"

const SignUpSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().trim().toLowerCase().email("Invalid email address").max(254),
    password: z.string().min(12, "Password must be at least 12 characters").refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password is too long"),
})

export async function login(formData: FormData) {
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    try {
        await signIn("credentials", {
            email,
            password,
            redirectTo: "/dashboard",
        })
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case "CredentialsSignin":
                    return { error: "Invalid credentials." }
                default:
                    return { error: "Something went wrong." }
            }
        }
        throw error
    }
}

export async function signUp(formData: FormData) {
    // 🛡️ Honeypot Check
    const honeypot = formData.get("confirm_email")
    if (honeypot) {
        // Silently fail or return an error. Returning error for now.
        return { error: "Spam detected. Please try again." }
    }

    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    const validatedFields = SignUpSchema.safeParse({ name, email, password })

    if (!validatedFields.success) {
        return { error: validatedFields.error.flatten().fieldErrors }
    }
    const normalized = validatedFields.data
    if (!(await rateLimit("signup:" + normalized.email, { windowMs: 3600000, max: 3 })).success) return { error: "Please try again later." }

    const existingUser = await prisma.user.findUnique({
        where: { email: normalized.email },
    })

    if (existingUser) {
        return { error: "User already exists with this email" }
    }

    const hashedPassword = await bcrypt.hash(normalized.password, 12)

    await prisma.user.create({
        data: {
            name: normalized.name,
            email: normalized.email,
            password: hashedPassword,
        },
    })

    return { success: "Account created successfully! You can now sign in." }
}
