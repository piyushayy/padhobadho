import { auth } from "@/auth"
import AppLayout from "@/components/app-layout"
import Link from "next/link"

export const metadata = { title: "Leaderboard | PadhoBadho" }

export default async function LeaderboardPage() {
    const session = await auth()
    return <AppLayout session={session}>
        <section className="mx-auto max-w-xl py-16 space-y-4">
            <h1 className="text-3xl font-semibold">Leaderboards are paused</h1>
            <p className="text-muted-foreground">We are checking score integrity and student privacy before publishing rankings. Your personal progress remains available.</p>
            <Link href="/dashboard" className="inline-block rounded-xl bg-primary text-primary-foreground px-5 py-3">View my progress</Link>
        </section>
    </AppLayout>
}
