import Link from "next/link"
import Logo from "@/components/Logo"

const sections: [string, string[]][] = [
  ["What UniPath is", [
    "UniPath guides Nigerian applicants step by step through admission and tells you if documents you send look correct and okay to use.",
    "UniPath does not apply for you, do official steps for you, do biometrics, sit any exam for you, guarantee admission, or sell admission slots. Only JAMB and your school give admission.",
  ]],
  ["Your account", [
    "Use your own email and keep your password private. Never send your JAMB password or OTP to UniPath or anybody else.",
    "Enter your profile code or PIN only on the official or authorised payment route.",
    "The details in your account must match your documents. If a detail is wrong, correct it or message support before you rely on it.",
  ]],
  ["Documents you send for checking", [
    "Sending a document is optional unless a school verification slot is marked Required. UniPath checks documents by human review and tells you if they look correct and okay to use.",
    "A Checked OK status means the document looks correct to us. The official decision is still JAMB's or your school's.",
    "Do not send documents that belong to another person without their permission.",
  ]],
  ["Official steps and fees", [
    "You do every official step yourself on the JAMB or school site, or at an accredited centre. UniPath shows official amounts separately from any UniPath charge.",
    "Confirm dates, fees and deadlines on the official source before you act or pay. Official information can change.",
    "Sandbox or test payments buy nothing real. If a payment amount says to be confirmed, do not pay yet.",
  ]],
  ["Schools", [
    "A school account must complete its profile and pass verification before full use. Verification documents must be true and belong to the school.",
    "A school must only add students it is authorised to add, using the email each student will sign up with.",
  ]],
  ["Fair use", [
    "Do not use UniPath to submit false information, impersonate another person or school, or interfere with the service for other users.",
    "UniPath may suspend an account used for fraud or abuse.",
  ]],
  ["Changes and contact", [
    "UniPath may update these terms as the service changes. The date below shows the current version.",
    "Questions about these terms: message UniPath support inside the app.",
  ]],
]

export default function TermsPage() {
  return <main className="min-h-screen bg-[#f7f8f3] px-5 py-10 text-[#17231b] sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="inline-flex"><Logo variant="light" className="h-11 w-auto" /></Link>
      <h1 className="mt-8 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">Terms of Use</h1>
      <p className="mt-3 text-sm text-[#667069]">Last updated 29 December 2026</p>
      {sections.map(([title, paragraphs]) => <section key={title} className="mt-8">
        <h2 className="text-lg font-semibold text-[#17351f]">{title}</h2>
        {paragraphs.map(text => <p key={text} className="mt-3 leading-7 text-[#425246]">{text}</p>)}
      </section>)}
      <p className="mt-12 text-sm text-[#667069]"><Link className="font-semibold text-[#17351f] underline" href="/privacy">Privacy Policy</Link> · <Link className="font-semibold text-[#17351f] underline" href="/auth">Back to UniPath</Link></p>
    </div>
  </main>
}
