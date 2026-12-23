import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import MockTestEngine from "@/components/mock-test-engine"

export const dynamic = "force-dynamic"

export default async function MockTestSession({
    params
}: {
    params: Promise<{ subjectId: string }>
}) {
    const session = await auth()
    if (!session?.user?.id) redirect("/auth/sign-in")

    const { subjectId } = await params

    // 1. Validate subject
    const subject = await prisma.subject.findUnique({
        where: { id: subjectId }
    })
    if (!subject) redirect("/mock-test")

    return (
        <div className="min-h-screen bg-background py-8 md:py-12">
            <MockTestEngine
                subjectId={subject.id}
                subjectName={subject.name}
            />
        </div>
    )
}
