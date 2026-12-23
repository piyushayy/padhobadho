"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, CheckCircle2, Flag, Loader2 } from "lucide-react"
import { submitQuestionAnswer } from "@/actions/practice"
import { submitTicket } from "@/actions/support"

type Question = { id: string; content: string; options: string[] }
type Feedback = { selected: number; correctOption: number; isCorrect: boolean; explanation: string | null }

export default function PracticeEngine({ sessionId, initialQuestions, subjectName, isGuest = false, initialGuestAttempts = 0 }: {
    sessionId: string; initialQuestions: Question[]; subjectName?: string; isGuest?: boolean; initialGuestAttempts?: number
}) {
    const [index, setIndex] = useState(0)
    const [selected, setSelected] = useState<number | null>(null)
    const [feedback, setFeedback] = useState<Record<string, Feedback>>({})
    const [busy, setBusy] = useState(false)
    const [done, setDone] = useState(false)
    const [limited, setLimited] = useState(initialGuestAttempts >= 5)
    const [error, setError] = useState("")
    const [reporting, setReporting] = useState(false)
    const [report, setReport] = useState("")
    const [reportStatus, setReportStatus] = useState("")
    const started = useRef(Date.now())
    const pending = useRef(false)
    const question = initialQuestions[index]
    const answer = feedback[question?.id]

    async function submit() {
        if (selected === null || pending.current || answer || limited || !question) return
        pending.current = true
        setBusy(true)
        setError("")
        try {
            const result = await submitQuestionAnswer(sessionId, question.id, selected, Math.min(86400, Math.max(0, Math.round((Date.now() - started.current) / 1000))))
            if (!result.ok) {
                setLimited(true)
                return
            }
            setFeedback(previous => ({ ...previous, [question.id]: {
                selected: "submittedAnswer" in result && typeof result.submittedAnswer === "number" ? result.submittedAnswer : selected,
                correctOption: result.correctOption, isCorrect: result.isCorrect, explanation: result.explanation
            }}))
            if (result.limitReached) setLimited(true)
        } catch {
            setError("We could not confirm your answer. Please retry.")
        } finally {
            pending.current = false
            setBusy(false)
        }
    }

    function next() {
        if (pending.current || limited) return
        if (index === initialQuestions.length - 1) { setDone(true); return }
        setIndex(i => i + 1)
        setSelected(null)
        setError("")
        setReporting(false)
        setReportStatus("")
        started.current = Date.now()
    }

    useEffect(() => {
        function handleKey(event: KeyboardEvent) {
            if (event.target instanceof HTMLElement && /INPUT|TEXTAREA|BUTTON|SELECT/.test(event.target.tagName)) return
            if (done || busy || limited || reporting) return
            const number = Number(event.key)
            if (!answer && Number.isInteger(number) && number >= 1 && number <= question.options.length) setSelected(number - 1)
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [answer, busy, done, limited, question, reporting])

    async function sendReport(event: React.FormEvent) {
        event.preventDefault()
        setReportStatus("")
        try {
            await submitTicket({ type: "CONTENT_ERROR", message: `Question ${question.id}: ${report}` })
            setReportStatus("Report submitted.")
            setReport("")
            setReporting(false)
        } catch { setReportStatus("Report could not be submitted.") }
    }

    const completed = Object.values(feedback)
    const correct = completed.filter(a => a.isCorrect).length
    if (!question || done || (limited && !answer)) return <main className="mx-auto max-w-xl px-4 py-10 space-y-5">
        <div className="rounded-xl border bg-card p-6 space-y-4">
            <h1 className="text-2xl font-semibold">{limited ? "Free guest trial complete" : "Practice results"}</h1>
            <p>{correct} correct out of {completed.length} answered.</p>
            {limited ? <><p className="text-muted-foreground">Create a free account to continue and keep your progress.</p><Link href="/auth/sign-up" className="inline-block rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Create free account</Link></>
                : <Link href="/practice" className="inline-block rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground">Practice another topic</Link>}
            <Link href="/practice" className="block text-sm underline">Back to practice</Link>
        </div>
    </main>

    return <main className="mx-auto max-w-3xl px-4 md:px-6 space-y-5">
        <header className="flex flex-wrap justify-between items-center gap-4 border-b pb-4">
            <div><Link href="/practice" className="text-sm inline-flex items-center gap-1 text-muted-foreground"><ArrowLeft size={14}/> Practice</Link>
                <h1 className="mt-1 text-xl font-semibold">{subjectName ?? "Practice"}</h1></div>
            {isGuest && <span className="rounded-md border px-3 py-2 text-sm">Free Guest Mode</span>}
        </header>
        <div className="flex justify-between text-sm text-muted-foreground"><span>Question {index + 1} of {initialQuestions.length}</span><span>{completed.length} answered · {correct} correct</span></div>
        <div className="h-2 rounded-full overflow-hidden bg-muted"><div className="h-full bg-primary" style={{ width: `${100 * index / initialQuestions.length}%` }}/></div>
        <section className="rounded-xl border bg-card p-5 md:p-8 space-y-5">
            <h2 className="text-xl md:text-2xl font-medium leading-relaxed whitespace-pre-wrap">{question.content}</h2>
            <div className="space-y-3" role="group" aria-label="Answer choices">
                {question.options.map((option, i) => {
                    const active = (answer?.selected ?? selected) === i
                    const style = answer ? i === answer.correctOption ? "border-emerald-600 bg-emerald-500/10" : active ? "border-red-500 bg-red-500/10" : "" : active ? "border-primary bg-primary/10" : "hover:bg-muted"
                    return <button key={i} disabled={busy || !!answer || limited} aria-pressed={active}
                        className={`rounded-lg border w-full p-4 text-left flex gap-3 items-center focus-visible:ring-2 focus-visible:ring-primary ${style}`}
                        onClick={() => setSelected(i)}>
                        <span className="w-7 h-7 border rounded-md flex items-center justify-center shrink-0">{String.fromCharCode(65 + i)}</span>
                        <span className="flex-1">{option}{answer && i === answer.correctOption && " — correct answer"}{answer && active && i !== answer.correctOption && " — your answer"}</span>
                        {answer && i === answer.correctOption && <CheckCircle2 size={18} className="shrink-0 text-emerald-700 dark:text-emerald-400"/>}
                    </button>
                })}
            </div>
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            {answer && <div role="status" className="rounded-lg border p-4 space-y-2">
                <h3 className="font-semibold">{answer.isCorrect ? "Correct" : "Not quite — review the solution"}</h3>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{answer.explanation || "An explanation has not been published for this question."}</p>
            </div>}
            <div className="flex flex-wrap justify-between items-center gap-3 border-t pt-4">
                {!isGuest ? <button onClick={() => setReporting(v => !v)} className="inline-flex items-center gap-2 text-sm text-muted-foreground"><Flag size={16}/> Report question</button> : <span/>}
                {answer ? limited ? <Link href="/auth/sign-up" className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-semibold">Create free account</Link> :
                    <button onClick={next} className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-semibold flex gap-2 items-center">{index === initialQuestions.length - 1 ? "View results" : "Next question"}<ArrowRight size={16}/></button> :
                    <div className="flex gap-2"><button onClick={next} disabled={busy} className="rounded-lg border px-4 py-3">Skip</button>
                        <button disabled={selected === null || busy} onClick={submit} className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-semibold disabled:opacity-50">{busy ? <Loader2 size={20} className="animate-spin"/> : "Check answer"}</button></div>}
            </div>
            {reporting && <form onSubmit={sendReport} className="space-y-2"><label htmlFor="report">What is wrong with this question?</label><textarea id="report" required maxLength={1500} value={report} onChange={e=>setReport(e.target.value)} className="w-full rounded-lg border bg-background p-3"/><button type="submit" className="rounded-lg border px-4 py-2">Submit report</button></form>}
            {reportStatus && <p role="status" className="text-sm">{reportStatus}</p>}
        </section>
    </main>
}

