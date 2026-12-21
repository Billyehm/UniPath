export type GuidedStage = {
  id: string
  title: string
  deadline: string
  prepare: string[]
  officialLabel: string
  officialUrl: string
  external: boolean
  proofLabel: string
  partnerTask: string
  feeLabel?: string
}

export const guidedStages: GuidedStage[] = [
  {
    id: 'readiness',
    title: 'Readiness check',
    deadline: 'Before registration',
    prepare: ['O’level credits', 'JAMB subject combination', 'Course and institution choices', 'Name and date of birth match'],
    officialLabel: 'My Institutions',
    officialUrl: '/dashboard/my-institutions',
    external: false,
    proofLabel: 'Result or document photo',
    partnerTask: 'Scanning only',
  },
  {
    id: 'profile-code',
    title: 'JAMB profile code',
    deadline: 'Before e-PIN purchase',
    prepare: ['Own phone number', 'NIN', 'SMS: NIN to 55019 or 66019', 'Profile code kept private'],
    officialLabel: 'JAMB',
    officialUrl: 'https://jamb.gov.ng/',
    external: true,
    proofLabel: 'Profile created confirmation',
    partnerTask: 'None',
  },
  {
    id: 'epin',
    title: 'Buy e-PIN',
    deadline: '15 January 2027',
    prepare: ['Profile code on own phone', 'Authorised seller', 'Official price', 'Payment receipt'],
    officialLabel: 'JAMB e-Facility',
    officialUrl: 'https://efacility.jamb.gov.ng/',
    external: true,
    proofLabel: 'Payment receipt',
    partnerTask: 'None',
    feeLabel: '₦7,200 without mock · ₦8,700 with mock',
  },
  {
    id: 'pre-registration',
    title: 'JAMB pre-registration',
    deadline: '17 January 2027',
    prepare: ['Personal details', 'Course and institution choices', 'Subject combination', 'O’level details'],
    officialLabel: 'JAMB pre-registration',
    officialUrl: 'https://prereg.jamb.gov.ng/sign-in',
    external: true,
    proofLabel: 'Pre-registration summary',
    partnerTask: 'Printing only',
    feeLabel: 'Free on JAMB',
  },
  {
    id: 'biometric-registration',
    title: 'Biometric registration',
    deadline: '17 January 2027',
    prepare: ['Accredited CBT centre', 'Profile code', 'e-PIN kept private', 'Registration slip'],
    officialLabel: 'JAMB accredited centres',
    officialUrl: 'https://jamb.gov.ng/',
    external: true,
    proofLabel: 'Registration slip',
    partnerTask: 'Printing only',
  },
  {
    id: 'exam-slip',
    title: 'Examination slip and UTME',
    deadline: '15–25 March 2027',
    prepare: ['Exam centre', 'Exam date and time', 'Examination slip', 'Approved items only'],
    officialLabel: 'JAMB e-Facility',
    officialUrl: 'https://efacility.jamb.gov.ng/',
    external: true,
    proofLabel: 'Examination slip',
    partnerTask: 'Printing only',
  },
  {
    id: 'result-olevel',
    title: 'Result and O’level upload',
    deadline: 'After UTME result',
    prepare: ['UTME score', 'O’level result', 'Upload status', 'Result slip'],
    officialLabel: 'JAMB e-Facility',
    officialUrl: 'https://efacility.jamb.gov.ng/',
    external: true,
    proofLabel: 'Result or upload confirmation',
    partnerTask: 'Printing or scanning',
  },
  {
    id: 'change-course',
    title: 'Change of course or institution',
    deadline: 'While JAMB window is open',
    prepare: ['UTME score', 'New course or institution', 'Subject combination', 'Official fee'],
    officialLabel: 'JAMB e-Facility',
    officialUrl: 'https://efacility.jamb.gov.ng/',
    external: true,
    proofLabel: 'Payment receipt or updated slip',
    partnerTask: 'Printing only',
  },
  {
    id: 'post-utme',
    title: 'Post-UTME or screening',
    deadline: 'School announcement',
    prepare: ['Eligibility', 'Official school fee', 'Required documents', 'Screening date'],
    officialLabel: 'My Institutions',
    officialUrl: '/dashboard/my-institutions',
    external: false,
    proofLabel: 'Screening form or receipt',
    partnerTask: 'Printing or scanning',
  },
  {
    id: 'caps',
    title: 'CAPS and admission',
    deadline: 'Admission window',
    prepare: ['Admission status', 'Offer details', 'Acceptance deadline', 'Admission letter'],
    officialLabel: 'JAMB e-Facility',
    officialUrl: 'https://efacility.jamb.gov.ng/',
    external: true,
    proofLabel: 'Admission status or letter',
    partnerTask: 'Printing only',
  },
  {
    id: 'clearance',
    title: 'Acceptance and clearance',
    deadline: 'School deadline',
    prepare: ['Acceptance fee', 'Clearance documents', 'School fees', 'Course registration'],
    officialLabel: 'My Institutions',
    officialUrl: '/dashboard/my-institutions',
    external: false,
    proofLabel: 'Receipt or clearance confirmation',
    partnerTask: 'Printing or photocopying',
  },
]

export const guidedStageIds = guidedStages.map((stage) => stage.id)
