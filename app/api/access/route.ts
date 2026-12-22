import { NextResponse } from 'next/server'
import { syncStudentAccessBestEffort } from '@/lib/access'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET() {
  const { user } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const admin = createAdminClient()
  const access = await syncStudentAccessBestEffort(admin, user)
  const [{ count: documents }, { count: selections }] = await Promise.all([
    admin.from('uploaded_documents').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
    admin.from('university_selections').select('university_id', { count: 'exact', head: true }).eq('user_id', user.id),
  ])
  return NextResponse.json({
    access,
    stages: {
      documents: documents ?? 0,
      institutions: selections ?? 0,
      paymentReady: (documents ?? 0) > 0 && (selections ?? 0) >= 3,
    },
  })
}
