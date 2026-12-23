import { auth } from "@/auth"
import AppLayout from "@/components/app-layout"
import Link from "next/link"

export const metadata = { title: "Peer battles | PadhoBadho" }

export default async function Page() {
    const session = await auth()
    return <AppLayout session={session}>
        <section className="mx-auto max-w-xl py-16 space-y-5">
            <h1 className="text-3xl font-semibold">Peer battles</h1>
            <p className="text-muted-foreground">Live matchmaking and verified competitive scores are not available yet. You can still attempt timed subject practice.</p>
            <Link href="/mock-test" className="inline-block rounded-xl bg-primary text-primary-foreground px-5 py-3">Browse mock tests</Link>
        </section>
    </AppLayout>
}
