import Link from 'next/link'
import { ArrowLeft, FileCheck2, Mail, MessageCircle, UserRound } from 'lucide-react'
import { notFound } from 'next/navigation'
import AccountTypeAdminControl from '@/components/admin/AccountTypeAdminControl'
import DocumentReviewList from '@/components/admin/DocumentReviewList'
import { requireStaff } from '@/lib/auth'
import { formatDate } from '@/lib/format'
import { getStudentDetail } from '@/lib/data/admin'

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff()
  const { id } = await params
  const student = await getStudentDetail(id)
  if (!student) notFound()

  return <div className="admin-page"><Link href="/admin/students" className="inline-flex w-fit min-h-9 items-center gap-2 text-sm font-bold text-[#31583b]"><ArrowLeft className="size-4" />Back to students</Link><section className="rounded-2xl border border-[#dfe3da] bg-white p-4 sm:p-6"><div className="flex flex-col justify-between gap-5 sm:flex-row"><div className="flex items-start gap-4"><span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#eff4ea] text-[#17351f]">{student.avatarUrl ? <img src={student.avatarUrl} alt="" className="h-full w-full object-cover" /> : <UserRound className="size-7" />}</span><div className="min-w-0 break-words"><p className="eyebrow-dark">Applicant record</p><h2 className="mt-1 text-2xl font-bold tracking-tight">{student.name}</h2><p className="mt-1 flex items-center gap-2 text-sm text-[#667069]"><Mail className="size-4" />{student.email}</p><p className="mt-2 text-xs text-[#667069]">{student.applicationNumber || 'Application ID pending'} · Joined {formatDate(student.joinedAt)}</p></div></div><Link href="/admin/support/inbox" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#cfd6cc] px-4 text-sm font-bold text-[#31583b]"><MessageCircle className="size-4" />View support tickets</Link></div><div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#edf0e9] pt-5 sm:grid-cols-3"><div><span className="text-xs font-bold uppercase tracking-wide text-[#667069]">Application</span><strong className="mt-1 block text-sm capitalize">{student.applicationStatus?.replaceAll('_', ' ') || 'Not started'}</strong></div><div><span className="text-xs font-bold uppercase tracking-wide text-[#667069]">Payment</span><strong className="mt-1 block text-sm capitalize">{student.paymentStatus?.replaceAll('_', ' ') || 'Not configured'}</strong></div><div><span className="text-xs font-bold uppercase tracking-wide text-[#667069]">Universities</span><strong className="mt-1 block text-sm">{student.selectedUniversities.join(', ') || 'None selected'}</strong></div></div><div className="mt-6 border-t border-[#edf0e9] pt-5"><AccountTypeAdminControl userId={student.id} initialAccountType={student.accountType} /></div></section><section><div className="mb-5 flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eff4ea] text-[#17351f]"><FileCheck2 className="size-5" /></span><div><h2 className="text-lg font-bold">Documents to check</h2><p className="text-sm text-[#667069]">Check documents are correct and okay to use, then send the result.</p></div></div><DocumentReviewList documents={student.documentsForReview} /></section></div>
}
