import Link from 'next/link'
import { ArrowLeft, UploadCloud } from 'lucide-react'

export default function UploadingDocumentsGuide() {
  return <div className="page-stack narrow-page up-support-guide">
    <Link className="back-link" href="/dashboard/support"><ArrowLeft />Help & Support</Link>
    <section className="adm-card up-guide-card">
      <div className="flex items-start gap-4 up-guide-head">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e1ede0] text-[#17351f] up-guide-icon"><UploadCloud className="size-6" /></span>
        <div>
          <p className="eyebrow-dark">Guidance</p>
          <h2 className="mt-1 text-2xl font-bold up-guide-title">Sending documents for checking</h2>
        </div>
      </div>
      <div className="guide-body">
        <h3>How to send a document for checking</h3>
        <ol>
          <li>Open your <strong>checklist</strong>.</li>
          <li>Tap the document you want UniPath to check.</li>
          <li>Drop your file into the box, or tap <strong>choose a file</strong> to pick one from your device.</li>
          <li>Tap <strong>Send for checking</strong> and wait for sending to finish. UniPath only checks the document is correct and okay to use. You still do the official step yourself.</li>
        </ol>
        <h3>Accepted files</h3>
        <ul>
          <li>Formats: PDF, JPG, JPEG, PNG, or WebP.</li>
          <li>Maximum size: 10 MB per file.</li>
          <li>Make sure the document is clear and readable. Blurry photos get sent back.</li>
        </ul>
        <h3>Sending a clearer copy</h3>
        <p>Open the same checklist item and send the new file for checking. It replaces the old copy here.</p>
        <h3>Written responses</h3>
        <p>Type your answer in the text box on the checklist item. It saves when you tap outside the box.</p>
        <h3>What happens after you send it</h3>
        <p>Status becomes <strong>Checking</strong>. If the document looks correct, it shows <strong>Checked OK</strong>: this looks correct to us and okay to use. The official decision is still JAMB’s or your school’s. If anything is wrong, you will be asked for a clearer or correct copy.</p>
      </div>
    </section>
  </div>
}
