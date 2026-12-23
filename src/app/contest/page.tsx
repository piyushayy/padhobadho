import { auth } from "@/auth"
import AppLayout from "@/components/app-layout"
import Link from "next/link"

export const metadata = { title: "Scheduled contests | PadhoBadho" }

export default async function Page() {
    const session = await auth()
    return <AppLayout session={session}>
        <section className="mx-auto max-w-xl py-16 space-y-5">
            <h1 className="text-3xl font-semibold">Scheduled contests</h1>
            <p className="text-muted-foreground">No verified contest is currently scheduled. You can still attempt timed subject practice.</p>
            <Link href="/mock-test" className="inline-block rounded-xl bg-primary text-primary-foreground px-5 py-3">Browse mock tests</Link>
        </section>
    </AppLayout>
}
