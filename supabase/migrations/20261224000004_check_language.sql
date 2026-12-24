-- Check language for requirement copy.
-- UniPath guides the student step by step and only checks documents sent
-- to it are correct and okay to use. It does not process or submit
-- documents for the student, so requirement copy must say check/send for
-- checking, never submit/upload-to-UniPath. Titles are unchanged on
-- purpose: uploaded document_type is stored as the requirement title and
-- used to match existing documents. Idempotent: safe to run more than once.

update public.requirements
set description = 'Check your JAMB registration number and UTME result slip are correct.',
    guidance = 'Send a clear copy for checking. It should show your registration number, name and UTME result.',
    updated_at = now()
where id = 'utme-result-slip';

update public.requirements
set description = 'Check your WAEC, NECO or NABTEB result(s). Maximum two sittings, five credits including English and Mathematics.',
    guidance = 'Send every result you will use for checking. Make all subjects and grades readable.',
    updated_at = now()
where id = 'olevel-results';

update public.requirements
set description = 'Check your O’Level result is showing correctly on your JAMB CAPS profile.',
    guidance = 'Send a clear JAMB CAPS screenshot or confirmation for checking. The official CAPS upload is done by you or an accredited centre. UniPath only checks the evidence.',
    updated_at = now()
where id = 'jamb-caps-olevel-upload';

update public.requirements
set description = 'Check your recent passport photograph on a red background is clear and correct.',
    guidance = 'Send a copy for checking. Your face must be clearly visible, centred and unobstructed.',
    updated_at = now()
where id = 'passport-red-background';

update public.requirements
set description = 'Confirm the active email address and phone number you will use.',
    guidance = 'Send a clear confirmation screenshot for checking, showing the contact details you will use for screening updates.',
    updated_at = now()
where id = 'active-contact-details';

update public.requirements
set description = 'Check your screening slip after paying through the official school channel.',
    guidance = 'Send the completed slip for checking. Keep your payment record for your reference.',
    updated_at = now()
where id = 'uniuyo-screening-slip';

-- Live custom payment requirement created in Admin (found 2026-12-24):
-- "Payment for information processing" contradicted the guidance/checking model.
update public.requirements
set description = 'Payment for UniPath guidance and document checking.',
    guidance = 'Pay by bank transfer, USSD or debit card.',
    updated_at = now()
where id = 'req-1792669824607-823380'
  and description = 'Payment for information processing';
