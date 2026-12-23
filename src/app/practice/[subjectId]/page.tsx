import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import PracticeEngine from "@/components/practice-engine"
import { createPracticeSession } from "@/actions/practice"
import { DEFAULT_PRACTICE_QUESTIONS } from "@/lib/demo-practice"
import { snapshotQuestion } from "@/lib/assessment.mjs"
import { notFound } from "next/navigation"
import Link from "next/link"
import { cookies } from "next/headers"

export default async function PracticeSessionPage({ params }: { params: Promise<{ subjectId: string }> }) {
    const session = await auth()
    const isGuest = !session?.user?.id
    const { subjectId } = await params
    let subject: { id: string; name: string } | null = null
    let questions: { id: string; content: string; options: string[] }[] = []
    let sessionId = "guest-session"
    let demo = false
    try {
        subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { id: true, name: true } })
        if (subject) {
            const candidates = await prisma.question.findMany({
                where: { subjectId }, take: 100, orderBy: [{ createdAt: "asc" }, { id: "asc" }]
            })
            questions = candidates.flatMap(q => {
                const snapshot = snapshotQuestion(q)
                return snapshot ? [{ id: q.id, content: snapshot.content, options: snapshot.options }] : []
            }).sort(() => Math.random() - 0.5).slice(0, isGuest ? 5 : 15)
            if (!isGuest && questions.length) sessionId = await createPracticeSession(subjectId, questions.map(q => q.id))
        }
    } catch (error) {
        console.error("Practice unavailable", error)
        if (!isGuest) return <Unavailable />
    }
    if (!questions.length) {
        if (!isGuest || subjectId !== "sample") return <Unavailable />
        demo = true
        questions = DEFAULT_PRACTICE_QUESTIONS.map(({ id, content, options }) => ({ id, content, options }))
    }
    if (!subject && !demo) notFound()
    const jar = await cookies()
    const guestAttempts = Math.max(0, Number.parseInt(jar.get("pb_guest_attempts")?.value ?? "0", 10) || 0)
    return <div className="min-h-screen bg-background py-8">
        <PracticeEngine sessionId={sessionId} initialQuestions={questions} subjectName={demo ? "Sample practice (not exam-specific)" : subject?.name}
            isGuest={isGuest} initialGuestAttempts={guestAttempts} />
    </div>
}

function Unavailable() {
    return <main className="mx-auto max-w-xl px-5 py-16 space-y-4">
        <h1 className="text-2xl font-semibold">Practice unavailable</h1>
        <p className="text-muted-foreground">No verified questions are available right now. Try another subject or return later.</p>
        <Link href="/practice" className="underline">Back to practice</Link>
    </main>
}

