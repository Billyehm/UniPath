import Link from "next/link"
import Logo from "@/components/Logo"

const sections: [string, string[]][] = [
  ["What we collect", [
    "Account details you give us, such as your name, email, phone number and account type.",
    "Admission details you add, such as your chosen institutions, guided journey progress, checklist status and JAMB registration number if you add it.",
    "Documents you choose to send for checking, and school profile and verification documents a school sends.",
    "Payment references and status for UniPath payments. Card and bank details are handled by the payment provider, not stored by UniPath.",
  ]],
  ["Why we use it", [
    "To run your account, guide your next step, check documents you send, connect school free passes, send deadline and account messages, and keep the service secure.",
    "We do not sell your personal information. We do not use documents you send for checking for any other purpose.",
  ]],
  ["Who processes it for us", [
    "UniPath uses service providers to run the app, including hosting, database and authentication, email delivery, and payment and airtime providers when those features are used.",
    "Official steps happen on JAMB or school sites under their own privacy policies. UniPath does not receive your JAMB password or OTP.",
  ]],
  ["School accounts", [
    "If your school adds your email, the school can see your progress milestones in its Student Dashboard, such as stages reached and documents sent for checking. The school does not see your password.",
  ]],
  ["Keeping and deleting", [
    "We keep account information while your account is active and as needed for payment records, security and legal duties.",
    "To ask for correction or deletion of your information, message UniPath support inside the app. Some records may need to be kept where the law or a payment dispute requires it.",
  ]],
  ["Security", [
    "Access to documents is restricted to you and authorised UniPath staff who need it for checking or support. School verification documents are stored privately.",
    "Keep your password private. Never share your JAMB password or OTP with anybody, including anybody claiming to be UniPath.",
  ]],
  ["Changes and contact", [
    "UniPath may update this policy as the service changes. The date below shows the current version.",
    "Questions about privacy: message UniPath support inside the app.",
  ]],
]

export default function PrivacyPage() {
  return <main className="min-h-screen bg-[#f7f8f3] px-5 py-10 text-[#17231b] sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex"><Logo variant="light" className="h-11 w-auto" /></Link>
      <h1 className="mt-8 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Privacy Policy</h1>
      <p className="mt-3 text-sm text-[#667069]">Last updated 29 December 2026</p>
      {sections.map(([title, paragraphs]) => <section key={title} className="mt-8">
        <h2 className="text-lg font-semibold text-[#17351f]">{title}</h2>
        {paragraphs.map(text => <p key={text} className="mt-3 leading-7 text-[#425246]">{text}</p>)}
      </section>)}
      <p className="mt-12 text-sm text-[#667069]"><Link className="font-semibold text-[#17351f] underline" href="/terms">Terms of Use</Link> · <Link className="font-semibold text-[#17351f] underline" href="/auth">Back to UniPath</Link></p>
    </div>
  </main>
}
