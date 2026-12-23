import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect, notFound } from "next/navigation"
import Link from "next/link"
import { ShareCard } from "@/components/share-card"
import { readSnapshot, snapshotQuestion } from "@/lib/assessment.mjs"

export default async function MockTestResults({ params }: { params: Promise<{ sessionId: string }> }) {
    const session = await auth()
    if (!session?.user?.id) redirect("/auth/sign-in")
    const { sessionId } = await params
    const attempt = await prisma.mockSession.findFirst({
        where: { id: sessionId, userId: session.user.id, completed: true },
        include: { subject: true, questions: { include: { question: true }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] } }
    })
    if (!attempt) notFound()

    const legacy = attempt.questions.some(q => !q.questionSnapshot)
    const correct = attempt.questions.filter(q => q.isCorrect === true).length
    const incorrect = attempt.questions.filter(q => q.userAnswer !== null && q.isCorrect === false).length
    const skipped = attempt.questions.filter(q => q.userAnswer === null).length
    const attempted = correct + incorrect
    const accuracy = attempted ? (100 * correct / attempted).toFixed(1) : "0"
    return (
        <main className="min-h-screen bg-background py-10 px-4 md:px-6">
            <div className="mx-auto max-w-4xl space-y-8">
                <header className="border-b pb-5">
                    <p className="text-sm text-muted-foreground">{attempt.subject.name} · Timed practice</p>
                    <h1 className="text-3xl font-semibold">Test results</h1>
                </header>
                {legacy && <p className="rounded-lg border p-3 text-sm text-muted-foreground">This is a historical result. The original paper and marking rules may not have been preserved; do not use it for ranking.</p>}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                        ["Score", legacy ? String(attempt.score) : `${attempt.score} / ${attempt.questions.length * attempt.correctMark}`],
                        ["Accuracy", `${accuracy}%`],
                        ["Correct / wrong", `${correct} / ${incorrect}`],
                        ["Skipped", String(skipped)]
                    ].map(([label, value]) => <div key={label} className="rounded-xl border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>)}
                </div>
                <p className="text-sm text-muted-foreground">Time: {Math.floor(attempt.timeSpent / 60)}m {attempt.timeSpent % 60}s · {attempted} answered</p>
                {!legacy && <ShareCard title={attempt.subject.name + " timed practice"} subtitle="PadhoBadho practice result" score={attempt.score} accuracy={accuracy}/>}
                <div className="flex flex-wrap gap-3">
                    <Link href="/practice/mistakes" className="rounded-lg bg-primary px-5 py-3 text-primary-foreground font-semibold">Review mistakes</Link>
                    <Link href="/dashboard" className="rounded-lg border px-5 py-3 font-semibold">Dashboard</Link>
                </div>
                <section className="space-y-4">
                    <h2 className="text-xl font-semibold">Answer review</h2>
                    {attempt.questions.map((row, index) => {
                        const q = readSnapshot(row.questionSnapshot) ?? snapshotQuestion(row.question)
                        if (!q) return null
                        const status = row.userAnswer === null ? "Skipped" : row.isCorrect ? "Correct" : "Incorrect"
                        return (
                            <article key={row.id} className="border rounded-xl bg-card p-5 space-y-4">
                                <div className="flex justify-between text-sm"><span>Question {index + 1}</span><span className={row.isCorrect ? "text-emerald-700 dark:text-emerald-400" : row.userAnswer !== null ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}>{status}</span></div>
                                <p className="font-medium whitespace-pre-wrap">{q.content}</p>
                                <ul className="space-y-2">{q.options.map((option, i) => <li key={i} className={`rounded-lg border p-3 text-sm ${i === q.correctOption ? "border-emerald-600/50 bg-emerald-500/10" : i === row.userAnswer ? "border-red-500/50 bg-red-500/10" : ""}`}>
                                    {String.fromCharCode(65 + i)}. {option}{i === q.correctOption ? " — correct answer" : ""}{i === row.userAnswer ? " — your answer" : ""}
                                </li>)}</ul>
                                {q.explanation && <p className="text-sm leading-relaxed whitespace-pre-wrap"><strong>Explanation:</strong> {q.explanation}</p>}
                            </article>
                        )
                    })}
                </section>
            </div>
        </main>
    )
}

