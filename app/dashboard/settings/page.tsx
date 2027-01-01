import Link from 'next/link'
import { Bell, ChevronRight, CreditCard, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'

export default function SettingsPage() {
  return <div className="page-stack narrow-page up-settings"><section className="page-intro"><div><p className="eyebrow-dark">Settings</p><h2>Your account controls.</h2></div></section><section className="adm-card settings-list"><Link href="/dashboard/profile"><span><UserRound /></span><div><strong>Personal information</strong></div><ChevronRight /></Link><Link href="/dashboard/notifications"><span><Bell /></span><div><strong>Notification preferences</strong></div><ChevronRight /></Link><Link href="/dashboard/payment"><span><CreditCard /></span><div><strong>UniPath payment</strong></div><ChevronRight /></Link><button><span><LockKeyhole /></span><div><strong>Password and security</strong><small className="helper-note">Never share your password or OTP with anybody</small></div><ChevronRight /></button><button><span><ShieldCheck /></span><div><strong>Privacy and data</strong></div><ChevronRight /></button></section></div>
}
