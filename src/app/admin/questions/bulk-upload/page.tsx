"use client"

import { useState, useTransition, useEffect } from "react"
import { bulkUploadQuestions } from "@/actions/bulk-upload"
import { getSubjects } from "@/actions/questions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { AlertCircle, CheckCircle, FileUp, Download } from "lucide-react"
import Papa from "papaparse"

type Report = Awaited<ReturnType<typeof bulkUploadQuestions>>

export default function BulkUploadPage() {
    const [isPending, startTransition] = useTransition()
    const [report, setReport] = useState<Report | null>(null)
    const [approved, setApproved] = useState(false)
    const [subjects, setSubjects] = useState<Awaited<ReturnType<typeof getSubjects>>>([])
    const [selectedSubject, setSelectedSubject] = useState("")
    const [selectedTopic, setSelectedTopic] = useState("")

    useEffect(() => {
        getSubjects().then(setSubjects).catch(() => toast.error("Could not load subjects"))
    }, [])

    const activeTopics = subjects.find(s => s.id === selectedSubject)?.topics || []
    const ready = Boolean(report?.questions?.length)

    function clearReview() {
        setReport(null)
        setApproved(false)
    }

    const handleUpload = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const publishing = ready && approved
        const formData = new FormData(e.currentTarget)
        formData.set("subjectId", selectedSubject)
        formData.set("topicId", selectedTopic)
        formData.set("preview", String(!publishing))
        if (publishing) {
            formData.set("approved", "yes")
            formData.set("reviewHash", report?.reviewHash || "")
        }
        clearReview()

        startTransition(async () => {
            try {
                const res = await bulkUploadQuestions(formData)
                if (res.error) toast.error(res.error)
                else {
                    setReport(res)
                    if (publishing && res.count) toast.success(`Imported ${res.count} questions!`)
                    if (res.errors?.length) toast.warning("Some rows were skipped. Check the report.")
                }
            } catch {
                toast.error("Import request failed. Preview the batch again before retrying.")
            }
        })
    }

    const downloadTemplate = () => {
        const csv = Papa.unparse([{
            subject: subjects.find(s => s.id === selectedSubject)?.name || "Mathematics",
            topic: activeTopics.find(t => t.id === selectedTopic)?.name || "Algebra",
            difficulty: "EASY", question: "If f(x) = x², what is f'(3)?",
            option1: "3", option2: "6", option3: "9", option4: "None",
            correctOption: "B", explanation: "The derivative is 2x, so 2(3) = 6.",
            sourceUrl: "", sourcePermission: "",
        }])
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
        const link = document.createElement("a")
        link.href = url
        link.download = "question_template.csv"
        link.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div className="container mx-auto py-10 max-w-3xl space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2">Question Import</h1>
                <p className="text-muted-foreground">Import authored or authorized questions from CSV. Preview the batch before publishing to the question bank.</p>
            </div>

            <div className="bg-card border rounded-lg p-6 space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="subject">Subject (optional)</Label>
                        <select
                            id="subject"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={selectedSubject}
                            disabled={isPending}
                            onChange={e => { setSelectedSubject(e.target.value); setSelectedTopic(""); clearReview() }}
                        >
                            <option value="">Detect from CSV</option>
                            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="topic">Topic (optional)</Label>
                        <select
                            id="topic"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={selectedTopic}
                            disabled={!selectedSubject || isPending}
                            onChange={e => { setSelectedTopic(e.target.value); clearReview() }}
                        >
                            <option value="">Detect from CSV</option>
                            {activeTopics.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-muted/50 rounded-md border border-dashed">
                    <p className="text-sm text-muted-foreground">100 questions or 750 KB per batch. Four options; answer A–D or 1–4. Subject/topic must match the library. Math Markdown is supported.</p>
                    <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-2">
                        <Download size={16} /> Template
                    </Button>
                </div>

                <form onSubmit={handleUpload} className="space-y-5">
                    <div className="space-y-2">
                        <Label htmlFor="csv">CSV file</Label>
                        <Input id="csv" name="csv_file" type="file" accept=".csv" required disabled={isPending} onChange={clearReview} className="cursor-pointer" />
                    </div>

                    {report && (
                        <div className="space-y-4 pt-4 border-t" aria-live="polite">
                            <p className="flex items-center gap-2 font-medium">
                                <CheckCircle size={20} /> {report.count || 0} {report.questions ? "ready to publish" : "questions imported"}
                            </p>
                            {!!report.errors?.length && (
                                <div className="space-y-2">
                                    <p className="flex items-center gap-2 text-destructive font-medium"><AlertCircle size={20} /> Skipped ({report.errors.length})</p>
                                    <ul className="list-disc pl-6 text-sm text-destructive space-y-1 max-h-48 overflow-y-auto">
                                        {report.errors.map((error, i) => <li key={i}>{error}</li>)}
                                    </ul>
                                </div>
                            )}
                            {!!report.questions?.length && (
                                <>
                                    <div className="max-h-[32rem] overflow-y-auto space-y-3">
                                        {report.questions.map(q => (
                                            <article key={q.rowNumber} className="border rounded-lg p-4 space-y-2 text-sm break-words">
                                                <p className="text-muted-foreground">Row {q.rowNumber} · {q.subject} / {q.topic} · {q.difficulty}</p>
                                                <p className="font-semibold whitespace-pre-wrap">{q.content}</p>
                                                <ol className="space-y-1">
                                                    {q.options.map((option, i) => <li key={i} className={i === q.correctOption ? "font-semibold text-green-600 dark:text-green-400" : ""}>{String.fromCharCode(65 + i)}. {option} {i === q.correctOption && "(Correct)"}</li>)}
                                                </ol>
                                                {q.explanation && <p className="whitespace-pre-wrap">Explanation: {q.explanation}</p>}
                                                {q.sourceUrl && <p className="text-xs text-muted-foreground">Source: {q.sourceUrl}<br/>Permission: {q.sourcePermission}</p>}
                                            </article>
                                        ))}
                                    </div>
                                    <label className="flex gap-3 items-start text-sm">
                                        <input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} className="mt-1 accent-primary" />
                                        <span>I checked the questions, correct answers, and permission to republish. I understand these questions will become available to students.</span>
                                    </label>
                                </>
                            )}
                        </div>
                    )}

                    <Button type="submit" disabled={isPending || (ready && !approved)} className="gap-2">
                        <FileUp size={18} /> {isPending ? "Processing..." : ready ? "Publish approved questions" : "Preview questions"}
                    </Button>
                </form>
            </div>
        </div>
    )
}
