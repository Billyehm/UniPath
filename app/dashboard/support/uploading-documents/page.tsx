import Link from 'next/link'
import { ArrowLeft, UploadCloud } from 'lucide-react'

export default function UploadingDocumentsGuide() {
  return <div className="page-stack narrow-page">
    <Link className="back-link" href="/dashboard/support"><ArrowLeft />Help & Support</Link>
    <section className="adm-card">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#e1ede0] text-[#17351f]"><UploadCloud className="size-6" /></span>
        <div>
          <p className="eyebrow-dark">Guidance</p>
          <h2 className="mt-1 text-2xl font-bold">Uploading documents</h2>
        </div>
      </div>
      <div className="guide-body">
        <h3>How to upload</h3>
        <ol>
          <li>Open <strong>My Documents</strong> from the sidebar.</li>
          <li>Tap the requirement you want to submit for.</li>
          <li>Drop your file into the upload area, or tap <strong>choose a file</strong> to pick one from your device.</li>
          <li>Tap <strong>Upload document</strong> and wait for the upload to finish.</li>
        </ol>
        <h3>Accepted files</h3>
        <ul>
          <li>Formats: PDF, JPG, JPEG, PNG, or WebP.</li>
          <li>Maximum size: 10 MB per file.</li>
          <li>Make sure the document is clear and readable. Blurry photos get sent back.</li>
        </ul>
        <h3>Replacing a document</h3>
        <p>Open the same checklist item and upload the new file. It replaces the old one.</p>
        <h3>Written responses</h3>
        <p>Type your answer in the text box on the checklist item. It saves when you tap outside the box.</p>
        <h3>What happens after you upload</h3>
        <p>Status becomes <strong>Processing</strong> while the file is checked. If anything is wrong, you will be asked for a clearer or correct copy.</p>
      </div>
    </section>
  </div>
}
