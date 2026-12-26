import type { DocumentSlot } from '@/lib/school-verification'

export type SampleKind =
  | 'olevel-result'
  | 'jamb-slip'
  | 'caps-screen'
  | 'passport-photo'
  | 'receipt'
  | 'sms-confirmation'
  | 'summary-form'
  | 'exam-slip'
  | 'admission-letter'
  | 'certificate'
  | 'letterhead-letter'
  | 'id-card'
  | 'csv-table'
  | 'profile-photo'
  | 'generic-document'

export type UploadGuide = {
  title: string
  /** Short document name used in "Tap to choose your …" labels. */
  shortName?: string
  what: string
  mustShow: string[]
  sample: SampleKind
  avoid?: string
}

const NO_SECRETS = 'Do not send a photo that shows your password, OTP, profile code or e-PIN. Cover them first if they appear.'

export const guidedStageGuides: Record<string, UploadGuide> = {
  readiness: {
    title: 'Your O’level result',
    shortName: 'O’level result',
    what: 'Attach a clear photo or PDF of your O’level result, WAEC, NECO or NABTEB. UniPath checks your subjects and credits fit your course before you spend money. If you are awaiting result, attach the statement or slip you have now and send the real result when it is out.',
    mustShow: ['Your full name', 'Exam body and year (WAEC, NECO or NABTEB)', 'Every subject and grade, readable', 'Exam or candidate number'],
    sample: 'olevel-result',
    avoid: NO_SECRETS,
  },
  'profile-code': {
    title: 'JAMB profile-created reply',
    shortName: 'profile-created reply',
    what: 'Attach a screenshot or photo of the JAMB SMS reply confirming your profile was created. Cover the profile code itself before you attach it. UniPath only needs to confirm the profile exists on your own phone.',
    mustShow: ['JAMB as the sender', 'Message confirming the profile was created', 'Your name if shown', 'Profile code covered or hidden'],
    sample: 'sms-confirmation',
    avoid: 'Never send your profile code itself, your password or any OTP. Cover the code in the photo first.',
  },
  epin: {
    title: 'e-PIN payment receipt',
    shortName: 'e-PIN payment receipt',
    what: 'Attach the payment receipt for your JAMB e-PIN, from the bank, seller or payment page. Cover the PIN itself. UniPath checks you paid the official price to an authorised seller.',
    mustShow: ['Your name or profile name', 'Amount paid', 'Date of payment', 'Seller or bank name', 'PIN covered or hidden'],
    sample: 'receipt',
    avoid: 'Never send the e-PIN itself, your profile code, password or OTP. Cover the PIN in the photo first.',
  },
  'pre-registration': {
    title: 'Pre-registration summary',
    shortName: 'pre-registration summary',
    what: 'Attach a screenshot or photo of your JAMB pre-registration summary or confirmation page, showing the details and choices you entered.',
    mustShow: ['Your full name', 'Course and institution choices', 'Subject combination', 'O’level details entered'],
    sample: 'summary-form',
    avoid: NO_SECRETS,
  },
  'biometric-registration': {
    title: 'Registration slip from the centre',
    shortName: 'registration slip',
    what: 'Attach a clear photo of the registration slip the accredited centre gave you after capturing your fingerprints and photo.',
    mustShow: ['Your photo on the slip', 'JAMB registration number', 'Your full name', 'Course and institution choices'],
    sample: 'jamb-slip',
    avoid: NO_SECRETS,
  },
  'exam-slip': {
    title: 'Examination slip',
    shortName: 'examination slip',
    what: 'Attach a clear photo or PDF of your JAMB examination slip, the one that shows where and when you will sit the UTME.',
    mustShow: ['Your full name and registration number', 'Exam centre name and address', 'Exam date', 'Exam time'],
    sample: 'exam-slip',
    avoid: NO_SECRETS,
  },
  'result-olevel': {
    title: 'UTME result slip or CAPS O’level page',
    shortName: 'UTME result slip or CAPS page',
    what: 'Attach your UTME result slip, or a screenshot of the JAMB CAPS page showing your O’level result. UniPath checks your score and that your O’level subjects and grades are showing correctly.',
    mustShow: ['Your full name and registration number', 'UTME score, if it is the result slip', 'O’level subjects and grades, if it is the CAPS page'],
    sample: 'jamb-slip',
    avoid: NO_SECRETS,
  },
  'change-course': {
    title: 'Change receipt or updated slip',
    shortName: 'change receipt or updated slip',
    what: 'Attach the payment receipt for your change of course or institution, or the updated slip showing your new choice.',
    mustShow: ['Your full name and registration number', 'New course or institution', 'Amount and date, if it is a receipt'],
    sample: 'receipt',
    avoid: NO_SECRETS,
  },
  'post-utme': {
    title: 'Screening form or payment receipt',
    shortName: 'screening form or receipt',
    what: 'Attach your completed post-UTME or screening form, or the receipt for the screening fee from the school official portal.',
    mustShow: ['School name', 'Your full name and registration number', 'Amount and date, if it is a receipt', 'Screening date, if shown'],
    sample: 'summary-form',
    avoid: NO_SECRETS,
  },
  caps: {
    title: 'CAPS admission status or admission letter',
    shortName: 'admission status or letter',
    what: 'Attach a screenshot of your JAMB CAPS admission status, or a photo of your admission letter. UniPath checks the course and school on the offer are correct before you accept.',
    mustShow: ['Your full name and registration number', 'Admission status (offered, accepted or admitted)', 'Course offered', 'Institution name'],
    sample: 'caps-screen',
    avoid: NO_SECRETS,
  },
  clearance: {
    title: 'Acceptance or school fee receipt',
    shortName: 'fee receipt or clearance confirmation',
    what: 'Attach your acceptance fee or school fee receipt from the school official channel, or your clearance confirmation page.',
    mustShow: ['School name', 'Your full name and matric or registration number', 'What the payment was for', 'Amount and date'],
    sample: 'receipt',
    avoid: 'Do not send bank login details, card numbers, passwords or OTPs. The receipt alone is enough.',
  },
}

export const requirementGuides: Record<string, UploadGuide> = {
  'utme-result-slip': {
    title: 'JAMB registration number and UTME result slip',
    shortName: 'UTME result slip',
    what: 'Attach a clear photo or PDF of your UTME result slip. UniPath checks your registration number, name and score are correct.',
    mustShow: ['JAMB registration number', 'Your full name', 'UTME score'],
    sample: 'jamb-slip',
    avoid: NO_SECRETS,
  },
  'olevel-results': {
    title: 'Your O’level result(s)',
    shortName: 'O’level result',
    what: 'Attach a clear photo or PDF of every O’level result you will use, WAEC, NECO or NABTEB. Maximum two sittings. UniPath checks you have five credits including English and Mathematics.',
    mustShow: ['Your full name', 'Exam body and year', 'Every subject and grade, readable', 'Exam or candidate number'],
    sample: 'olevel-result',
    avoid: NO_SECRETS,
  },
  'jamb-caps-olevel-upload': {
    title: 'JAMB CAPS O’level page',
    shortName: 'CAPS O’level screenshot',
    what: 'Attach a screenshot of your JAMB CAPS page showing your O’level result, or the confirmation slip from the accredited centre. The official CAPS upload is done by you or the centre. UniPath only checks the evidence.',
    mustShow: ['Your full name or registration number', 'O’level subjects and grades on CAPS', 'Upload or confirmation status'],
    sample: 'caps-screen',
    avoid: NO_SECRETS,
  },
  'passport-red-background': {
    title: 'Recent passport photograph',
    shortName: 'passport photograph',
    what: 'Attach a recent passport photograph of yourself on a red background, the same kind used for official forms.',
    mustShow: ['Your face clearly visible and centred', 'Red background', 'No cap, glasses glare or shadow over the face', 'Recent photo, not an old one'],
    sample: 'passport-photo',
  },
  'active-contact-details': {
    title: 'Active email and phone confirmation',
    shortName: 'contact confirmation screenshot',
    what: 'Attach a screenshot or document showing the active email address and phone number you will use for screening updates, so UniPath can confirm they are correct and reachable.',
    mustShow: ['Email address you check often', 'Phone number that is on and reachable', 'Your name, if shown'],
    sample: 'sms-confirmation',
    avoid: 'Do not send any password or OTP that appears on the screen. Cover them first.',
  },
  'uniuyo-screening-slip': {
    title: 'Screening exercise slip',
    shortName: 'screening slip',
    what: 'Attach your completed screening exercise slip after paying through the official school channel. Keep your payment record for yourself.',
    mustShow: ['School name', 'Your full name and registration number', 'Screening details or date', 'Payment confirmation, if shown'],
    sample: 'summary-form',
    avoid: NO_SECRETS,
  },
}

export function requirementGuide(requirement: {
  id: string
  title: string
  description?: string | null
  guidance?: string | null
}): UploadGuide {
  const known = requirementGuides[requirement.id]
  if (known) return known
  return {
    title: requirement.title,
    shortName: requirement.title.charAt(0).toLowerCase() + requirement.title.slice(1),
    what:
      requirement.description?.trim() ||
      `Attach a clear photo or PDF of your ${requirement.title.toLowerCase()}. UniPath checks it is correct and okay to use.`,
    mustShow: [
      'Your full name, exactly as on your other documents',
      'Every word and number readable, nothing cut off',
      requirement.guidance?.trim() || 'The full document, not a cropped part of it',
    ],
    sample: 'generic-document',
    avoid: NO_SECRETS,
  }
}

export const schoolVerificationGuides: Record<DocumentSlot, UploadGuide> = {
  ministry_approval: {
    title: 'Ministry approval or registration certificate',
    shortName: 'approval letter or certificate',
    what: 'Attach the state Ministry of Education, SUBEB or quality-assurance approval letter, or the registration certificate for this school at this address. Public schools can attach the listing letter or principal appointment letter instead.',
    mustShow: ['School name', 'School address', 'Issuing ministry, SUBEB or agency', 'Approval or registration number and date, if shown'],
    sample: 'certificate',
  },
  cac_certificate: {
    title: 'CAC certificate',
    shortName: 'CAC certificate',
    what: 'Attach the Corporate Affairs Commission certificate for the school or its proprietor. The name and address should match the school, or explain the difference in the note.',
    mustShow: ['Registered name', 'RC or BN number', 'Date of registration', 'CAC stamp or seal'],
    sample: 'certificate',
  },
  authorization_letter: {
    title: 'Authorization letter on school letterhead',
    shortName: 'authorization letter',
    what: 'Attach a letter on the school letterhead, signed and stamped by the principal or proprietor, naming the contact person who manages UniPath for the school.',
    mustShow: ['School letterhead with name and address', 'Name of the contact person managing UniPath', 'Signature of principal or proprietor', 'School stamp'],
    sample: 'letterhead-letter',
  },
  contact_id: {
    title: 'Contact person government ID',
    shortName: 'government ID',
    what: 'Attach a clear photo of the contact person’s NIN slip or card, voter card, driver licence or international passport. Send the document only. Do not type the full NIN anywhere.',
    mustShow: ['Contact person photo', 'Full name matching the authorization letter', 'ID type clearly visible'],
    sample: 'id-card',
    avoid: 'Do not send bank details, passwords or OTPs with the ID.',
  },
  supporting_document: {
    title: 'Supporting document',
    shortName: 'supporting document',
    what: 'Optional. Attach anything else that supports the school, for example a NAPPS membership certificate or an exam centre approval.',
    mustShow: ['School name', 'Issuing body', 'Date or validity, if shown'],
    sample: 'certificate',
  },
}

export const csvGuide: UploadGuide = {
  title: 'Student list CSV file',
  shortName: 'student list CSV',
  what: 'Attach a CSV file with one student per row. Use the Download template button for the exact format, then fill in your students. The email must match the email each student will sign up with, or the free pass will not connect.',
  mustShow: ['Column: S/N', 'Column: Name, the student full name', 'Column: Email, the student sign-up email', 'One student per row, no merged cells'],
  sample: 'csv-table',
  avoid: 'Do not include student passwords, NINs or phone OTPs in the file. Name and email are enough.',
}

export const avatarGuide: UploadGuide = {
  title: 'Profile photo',
  shortName: 'profile photo',
  what: 'Choose a clear photo of your own face. It helps support and your school recognise your account.',
  mustShow: ['Your face clearly visible', 'Good light, no dark shadow', 'Only you in the photo', 'Recent photo'],
  sample: 'profile-photo',
}

export const documentUploaderGuides: Record<string, UploadGuide> = {
  'WAEC Result': requirementGuides['olevel-results'],
  'JAMB Profile': {
    title: 'JAMB profile confirmation',
    shortName: 'JAMB profile confirmation',
    what: 'Attach a screenshot or photo confirming your JAMB profile was created. Cover your profile code itself before you attach it.',
    mustShow: ['JAMB as the sender or on the page', 'Profile created confirmation', 'Profile code covered or hidden'],
    sample: 'sms-confirmation',
    avoid: 'Never send your profile code itself, your password or any OTP.',
  },
  'Passport Photograph': requirementGuides['passport-red-background'],
  Other: {
    title: 'Document for checking',
    shortName: 'document',
    what: 'Attach a clear photo or PDF of the document. UniPath checks it is correct and okay to use for your admission.',
    mustShow: ['Your full name', 'Every word and number readable', 'The full document, nothing cut off'],
    sample: 'generic-document',
    avoid: NO_SECRETS,
  },
}
