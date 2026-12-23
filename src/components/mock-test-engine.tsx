"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, BookmarkCheck, CheckCircle2, Clock, Loader2 } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { initMockSession, recordMockAnswer, submitMockTest } from "@/actions/mock-test"

type Attempt = Awaited<ReturnType<typeof initMockSession>>

export default function MockTestEngine({ subjectId, subjectName }: { subjectId: string; subjectName: string }) {
    const router = useRouter()
    const [attempt, setAttempt] = useState<Attempt | null>(null)
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)
    const [index, setIndex] = useState(0)
    const [remaining, setRemaining] = useState<number | null>(null)
    const [saving, setSaving] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [confirm, setConfirm] = useState(false)
    const [autoFailed, setAutoFailed] = useState(false)
    const pending = useRef(false)
    const offset = useRef(0)
    const autoSubmitted = useRef(false)

    const load = useCallback(async () => {
        setLoading(true)
        setError("")
        try {
            const data = await initMockSession(subjectId)
            offset.current = data.serverNow - Date.now()
            setAttempt(data)
            setRemaining(Math.max(0, Math.ceil((data.deadline - Date.now() - offset.current) / 1000)))
            setIndex(0)
        } catch {
            setError("The test could not be opened. Check your connection and try again.")
        } finally {
            setLoading(false)
        }
    }, [subjectId])

    useEffect(() => { void load() }, [load])

    useEffect(() => {
        if (!attempt) return
        const update = () => setRemaining(Math.max(0, Math.ceil((attempt.deadline - Date.now() - offset.current) / 1000)))
        const interval = setInterval(update, 500)
        document.addEventListener("visibilitychange", update)
        return () => {
            clearInterval(interval)
            document.removeEventListener("visibilitychange", update)
        }
    }, [attempt])

    const submit = useCallback(async () => {
        if (!attempt || pending.current) return
        pending.current = true
        setSubmitting(true)
        setError("")
        try {
            const result = await submitMockTest(attempt.sessionId)
            router.push(`/mock-test/results/${result.sessionId}`)
        } catch {
            setError("Submission failed. Your saved answers are retained. Please retry.")
            setAutoFailed(true)
            setSubmitting(false)
            pending.current = false
        }
    }, [attempt, router])

    useEffect(() => {
        if (remaining === 0 && !saving && !submitting && !autoSubmitted.current) {
            autoSubmitted.current = true
            void submit()
        }
    }, [remaining, saving, submitting, submit])

    async function save(answer: number | null, marked: boolean) {
        if (!attempt || pending.current || remaining === 0) return
        const question = attempt.questions[index]
        pending.current = true
        setSaving(true)
        setError("")
        try {
            await recordMockAnswer(attempt.sessionId, question.id, answer, marked)
            setAttempt(previous => previous ? {
                ...previous,
                questions: previous.questions.map(q => q.id === question.id ? { ...q, userAnswer: answer, markedForReview: marked } : q)
            } : previous)
        } catch {
            setError("Answer not confirmed. Your last saved answer is shown. Retry or reload to check the server.")
        } finally {
            pending.current = false
            setSaving(false)
        }
    }

    if (loading) return <div role="status" className="flex min-h-64 items-center justify-center gap-2"><Loader2 className="animate-spin" /> Opening test…</div>
    if (!attempt) return <div className="mx-auto max-w-xl rounded-xl border bg-card p-8 space-y-4">
        <h1 className="text-2xl font-semibold">Test unavailable</h1><p role="alert">{error}</p>
        <button onClick={load} className="rounded-lg bg-primary px-4 py-3 text-primary-foreground font-semibold">Try again</button>
        <Link href="/mock-test" className="block text-sm underline">Back to tests</Link>
    </div>

    const question = attempt.questions[index]
    const answered = attempt.questions.filter(q => q.userAnswer !== null).length
    const reviewed = attempt.questions.filter(q => q.markedForReview).length
    const disabled = saving || submitting || remaining === 0
    const time = remaining ?? 0

    return (
        <main className="mx-auto max-w-6xl px-4 md:px-6 space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div><p className="text-sm text-muted-foreground">Timed subject practice · +{attempt.correctMark} / {attempt.incorrectMark}</p>
                    <h1 className="text-2xl font-semibold">{subjectName}</h1></div>
                <div className="flex items-center gap-4">
                    <span role="status" className="text-sm text-muted-foreground">{saving ? "Saving…" : "Answers saved"}</span>
                    <span className={`flex items-center gap-2 font-mono text-xl tabular-nums ${time < 300 ? "text-red-600" : ""}`} aria-label="Time remaining">
                        <Clock size={20}/>{Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")}
                    </span>
                </div>
            </header>
            {error && <p role="alert" className="rounded-lg border border-red-500/40 p-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="grid lg:grid-cols-[1fr_280px] gap-5">
                <section className="border bg-card rounded-xl p-5 md:p-8 space-y-6">
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-muted-foreground">Question {index + 1} of {attempt.questions.length}</p>
                        <button type="button" aria-pressed={question.markedForReview} disabled={disabled}
                            onClick={() => save(question.userAnswer, !question.markedForReview)}
                            className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm disabled:opacity-50">
                            <BookmarkCheck size={16}/>{question.markedForReview ? "Marked" : "Mark for review"}
                        </button>
                    </div>
                    <h2 className="text-xl md:text-2xl font-medium whitespace-pre-wrap">{question.content}</h2>
                    <div role="group" aria-label="Answer options" className="space-y-3">
                        {question.options.map((option, i) => <button key={i} type="button" disabled={disabled}
                            aria-pressed={question.userAnswer === i} onClick={() => save(i, question.markedForReview)}
                            className={`w-full text-left rounded-lg border px-4 py-4 flex gap-3 items-center disabled:opacity-70 focus-visible:ring-2 focus-visible:ring-primary ${question.userAnswer === i ? "border-primary bg-primary/10" : "hover:bg-muted"}`}>
                            <span className="shrink-0 w-7 h-7 rounded border flex items-center justify-center font-semibold">{String.fromCharCode(65 + i)}</span>
                            <span>{option}</span>{question.userAnswer === i && <CheckCircle2 className="ml-auto shrink-0" size={18}/>}
                        </button>)}
                    </div>
                    <button disabled={disabled || question.userAnswer === null} onClick={() => save(null, question.markedForReview)} className="text-sm underline disabled:opacity-40">Clear answer</button>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                        <button disabled={disabled || index === 0} onClick={() => setIndex(i => i - 1)} className="flex items-center gap-2 rounded-lg border px-4 py-3 disabled:opacity-40"><ArrowLeft size={16}/> Previous</button>
                        {index < attempt.questions.length - 1
                            ? <button disabled={disabled} onClick={() => setIndex(i => i + 1)} className="flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 py-3 disabled:opacity-40 font-semibold">Next <ArrowRight size={16}/></button>
                            : <button disabled={disabled} onClick={() => setConfirm(true)} className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-40">Finish test</button>}
                    </div>
                </section>
                <aside className="rounded-xl bg-card border p-4 space-y-4 self-start">
                    <h2 className="font-semibold">Question overview</h2>
                    <p className="text-sm text-muted-foreground">{answered} answered · {reviewed} marked</p>
                    <div className="grid grid-cols-5 gap-2">{attempt.questions.map((q, i) => (
                        <button type="button" key={q.id} disabled={saving || submitting}
                            aria-label={`Question ${i + 1}, ${q.userAnswer !== null ? "answered" : "unanswered"}${q.markedForReview ? ", marked for review" : ""}`}
                            aria-current={i === index ? "step" : undefined} onClick={() => setIndex(i)}
                            className={`h-10 rounded-md border font-medium text-sm ${i === index ? "ring-2 ring-primary" : ""} ${q.userAnswer !== null ? "bg-primary/15 border-primary" : "bg-muted"}`}>
                            {i + 1}{q.markedForReview ? "*" : ""}
                        </button>
                    ))}</div>
                    <p className="text-xs text-muted-foreground">* Marked for review</p>
                    <button disabled={saving || submitting} onClick={() => remaining === 0 || autoFailed ? void submit() : setConfirm(true)}
                        className="w-full rounded-lg border px-4 py-3 font-semibold disabled:opacity-50">
                        {submitting ? "Submitting…" : remaining === 0 || autoFailed ? "Submit saved answers" : "Submit test"}
                    </button>
                    <p className="text-xs text-muted-foreground">Answers are saved to your account after each confirmed selection. The server enforces the time limit.</p>
                </aside>
            </div>
            {confirm && <section className="rounded-xl border bg-card p-4 space-y-3" role="region" aria-label="Confirm submission">
                <h2 className="font-semibold">Submit your test?</h2>
                <p className="text-sm">{answered} answered; {attempt.questions.length - answered} unanswered. You cannot change responses after submission.</p>
                <div className="flex gap-2">
                    <button onClick={() => setConfirm(false)} className="rounded-lg border px-4 py-2">Continue test</button>
                    <button disabled={submitting || saving} onClick={() => { setConfirm(false); void submit() }} className="rounded-lg bg-primary text-primary-foreground px-4 py-2 font-semibold">Confirm submission</button>
                </div>
            </section>}
        </main>
    )
}

