import { Suspense } from "react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { Sparkles } from "lucide-react"
import AppLayout from "@/components/app-layout"
import { ResourcesBrowser } from "@/components/resources-browser"

export const dynamic = "force-dynamic"

// External resources are source websites, not downloaded or verified content.
const CURATED_DEFAULT_RESOURCES: Record<string, Array<{ title: string, type: string, description: string, url: string }>> = {
    "CLASS-12": [{ title: "CBSE question paper portal", type: "LINK", description: "Browse available papers on the board website.", url: "https://www.cbse.gov.in/cbsenew/question-paper.html" }],
    "JEE": [{ title: "JEE Main website", type: "LINK", description: "Official examination information and published resources.", url: "https://jeemain.nta.nic.in" }],
    "NEET": [{ title: "NEET website", type: "LINK", description: "Examination notices and available public materials.", url: "https://exams.nta.ac.in/NEET/" }],
    "CUET-UG": [{ title: "CUET-UG website", type: "LINK", description: "Explore published examination information.", url: "https://exams.nta.ac.in/CUET-UG/" }],
    "SSC": [{ title: "SSC website", type: "LINK", description: "Examination notices and official resources.", url: "https://ssc.gov.in" }],
    "DSSSB": [{ title: "DSSSB website", type: "LINK", description: "Recruitment notices and published information.", url: "https://dsssb.delhi.gov.in" }]
}

async function ResourcesContent({ searchParams }: { searchParams?: { exam?: string } }) {
    const session = await auth()
    const isGuest = !session?.user?.id

    let targetExamId = ""
    let activeExamCode = searchParams?.exam || ""

    let allExams: any[] = []
    let subjects: any[] = []

    try {
        if (!isGuest) {
            const user = await prisma.user.findUnique({
                where: { id: session.user.id },
                select: { targetExamId: true, targetExam: true }
            })
            targetExamId = user?.targetExamId || ""
            if (!activeExamCode && user?.targetExam?.code) {
                activeExamCode = user.targetExam.code
            }
        }

        allExams = await prisma.exam.findMany({ orderBy: { code: "asc" } })
    } catch (err) {
        console.warn("Database notice in resources: using default exam catalog", err)
    }

    if (!allExams || allExams.length === 0) {
        allExams = [
            { id: "exam-class12", code: "CLASS-12", name: "Class 12 Boards" },
            { id: "exam-jee", code: "JEE", name: "JEE Main & Advanced" },
            { id: "exam-neet", code: "NEET", name: "NEET UG" },
            { id: "exam-cuet", code: "CUET-UG", name: "CUET UG" },
            { id: "exam-ssc", code: "SSC", name: "SSC Exams" },
            { id: "exam-dsssb", code: "DSSSB", name: "DSSSB Exams" }
        ]
    }

    const activeExam = allExams.find(e =>
        activeExamCode ? e.code.toUpperCase() === activeExamCode.toUpperCase() : e.id === targetExamId
    ) || allExams[0]

    const selectedExamId = activeExam?.id || ""
    const selectedCode = activeExam?.code || "CLASS-12"

    try {
        subjects = await prisma.subject.findMany({
            where: selectedExamId ? {
                exams: {
                    some: { id: selectedExamId }
                }
            } : undefined,
            include: {
                resources: true,
                _count: { select: { questions: true } }
            },
            orderBy: { name: "asc" }
        })
    } catch (err) {
        console.warn("Database notice in resources: using empty subjects fallback", err)
    }

    const fallbackResources = CURATED_DEFAULT_RESOURCES[selectedCode] || []

    return (
        <div className="space-y-10 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-border/40">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest mb-3">
                        <Sparkles size={12} /> 100% Free Study Vault
                    </div>
                    <h1 className="text-4xl md:text-5xl font-serif font-black tracking-tight mb-2 text-foreground">
                        {activeExam?.name || "Exam"} Vault
                    </h1>
                    <p className="text-muted-foreground font-medium text-base md:text-lg">
                        Browse published study materials and links to examination organizations.
                    </p>
                </div>

                <Link
                    href="/practice"
                    className="px-6 py-3 bg-primary text-background font-black text-xs uppercase tracking-wider rounded-xl hover:opacity-90 transition-all shadow-lg shadow-primary/25 shrink-0"
                >
                    Start Free Practice &rarr;
                </Link>
            </div>

            <ResourcesBrowser
                allExams={allExams}
                activeExam={activeExam}
                featuredResources={fallbackResources}
                subjects={subjects}
            />
        </div>
    )
}

export default async function ResourcesPage(props: { searchParams?: Promise<{ exam?: string }> }) {
    const session = await auth()
    const searchParams = props.searchParams ? await props.searchParams : undefined

    return (
        <AppLayout session={session}>
            <Suspense fallback={<div className="p-12 text-center text-muted-foreground">Loading Vault...</div>}>
                <ResourcesContent searchParams={searchParams} />
            </Suspense>
        </AppLayout>
    )
}
