export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type AppRole = 'admin' | 'support_agent' | 'applicant'
/** public.users.account_type — blank (null) means the user must choose on next login. */
export type AccountType = 'student' | 'school'
export type SchoolVerificationStatus = 'not_submitted' | 'pending_review' | 'approved' | 'rejected' | 'needs_more_info'
export type TicketStatus = 'open' | 'pending' | 'resolved'
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent'
export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'resubmission_requested'
export type ApplicationStatus = 'draft' | 'in_progress' | 'ready_for_review' | 'processing' | 'completed'
export type RequirementStatus = 'not_started' | 'processing' | 'action_needed' | 'completed'
export type UpdateCategory = 'important' | 'deadline' | 'general'
export type PaymentStatus = 'not_due' | 'due' | 'paid'

type Relationship = {
  foreignKeyName: string
  columns: string[]
  isOneToOne: boolean
  referencedRelation: string
  referencedColumns: string[]
}

export interface Database {
  public: {
    Tables: {
      roles: {
        Row: { id: number; name: AppRole; description: string; created_at: string }
        Insert: { id?: number; name: AppRole; description: string; created_at?: string }
        Update: { name?: AppRole; description?: string }
        Relationships: []
      }
      users: {
        Row: { id: string; email: string; role: AppRole; account_type: AccountType | null; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id: string; email: string; role?: AppRole; account_type?: AccountType | null; is_active?: boolean; created_at?: string; updated_at?: string }
        Update: { email?: string; role?: AppRole; account_type?: AccountType | null; is_active?: boolean; updated_at?: string }
        Relationships: []
      }
      user_profiles: {
        Row: { user_id: string; full_name: string; phone: string | null; application_number: string | null; date_of_birth: string | null; avatar_path: string | null; created_at: string; updated_at: string }
        Insert: { user_id: string; full_name?: string; phone?: string | null; application_number?: string | null; date_of_birth?: string | null; avatar_path?: string | null }
        Update: { full_name?: string; phone?: string | null; application_number?: string | null; date_of_birth?: string | null; avatar_path?: string | null }
        Relationships: Relationship[]
      }
      admin_users: {
        Row: { user_id: string; role_id: number; display_name: string; is_active: boolean; created_at: string; updated_at: string }
        Insert: { user_id: string; role_id: number; display_name: string; is_active?: boolean }
        Update: { role_id?: number; display_name?: string; is_active?: boolean }
        Relationships: Relationship[]
      }
      uploaded_documents: {
        Row: { id: string; user_id: string; document_type: string; original_name: string; storage_path: string; mime_type: string; size_bytes: number; review_status: ReviewStatus; submitted_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; document_type: string; original_name: string; storage_path: string; mime_type: string; size_bytes: number; review_status?: ReviewStatus }
        Update: { document_type?: string; original_name?: string; storage_path?: string; mime_type?: string; size_bytes?: number; review_status?: ReviewStatus }
        Relationships: Relationship[]
      }
      document_reviews: {
        Row: { id: string; document_id: string; reviewer_id: string; status: ReviewStatus; internal_notes: string | null; applicant_message: string | null; created_at: string }
        Insert: { id?: string; document_id: string; reviewer_id: string; status: ReviewStatus; internal_notes?: string | null; applicant_message?: string | null }
        Update: { status?: ReviewStatus; internal_notes?: string | null; applicant_message?: string | null }
        Relationships: Relationship[]
      }
      support_tickets: {
        Row: { id: string; user_id: string; subject: string; status: TicketStatus; priority: TicketPriority; assigned_to: string | null; created_at: string; updated_at: string; resolved_at: string | null }
        Insert: { id?: string; user_id: string; subject: string; status?: TicketStatus; priority?: TicketPriority; assigned_to?: string | null; resolved_at?: string | null }
        Update: { subject?: string; status?: TicketStatus; priority?: TicketPriority; assigned_to?: string | null; resolved_at?: string | null }
        Relationships: Relationship[]
      }
      support_messages: {
        Row: { id: string; ticket_id: string; sender_user_id: string; body: string; is_internal: boolean; created_at: string }
        Insert: { id?: string; ticket_id: string; sender_user_id: string; body: string; is_internal?: boolean }
        Update: { body?: string; is_internal?: boolean }
        Relationships: Relationship[]
      }
      audit_logs: {
        Row: { id: number; actor_user_id: string | null; action: string; entity_type: string; entity_id: string | null; metadata: Json; created_at: string }
        Insert: { actor_user_id?: string | null; action: string; entity_type: string; entity_id?: string | null; metadata?: Json }
        Update: never
        Relationships: Relationship[]
      }
      applications: {
        Row: { id: string; user_id: string; status: ApplicationStatus; payment_status: PaymentStatus; payment_amount: number | null; jamb_registration_number: string | null; state_of_residence: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; status?: ApplicationStatus; payment_status?: PaymentStatus; payment_amount?: number | null; jamb_registration_number?: string | null; state_of_residence?: string | null }
        Update: { status?: ApplicationStatus; payment_status?: PaymentStatus; payment_amount?: number | null; jamb_registration_number?: string | null; state_of_residence?: string | null }
        Relationships: Relationship[]
      }
      requirements: {
        Row: { id: string; title: string; description: string; guidance: string | null; accepted_files: string | null; submission_type: 'file' | 'text' | 'both' | 'payment'; amount_kobo: number | null; display_order: number; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id: string; title: string; description: string; guidance?: string | null; accepted_files?: string | null; submission_type?: 'file' | 'text' | 'both' | 'payment'; amount_kobo?: number | null; display_order?: number; is_active?: boolean }
        Update: { title?: string; description?: string; guidance?: string | null; accepted_files?: string | null; submission_type?: 'file' | 'text' | 'both' | 'payment'; amount_kobo?: number | null; display_order?: number; is_active?: boolean }
        Relationships: Relationship[]
      }
      payments: {
        Row: { id: string; user_id: string; requirement_id: string | null; reference: string; provider_reference: string | null; checkout_url: string | null; amount_kobo: number; status: 'pending' | 'successful' | 'failed'; payer_name: string | null; payer_email: string | null; payer_phone: string | null; provider_response: Json; verified_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; requirement_id?: string | null; reference: string; provider_reference?: string | null; checkout_url?: string | null; amount_kobo: number; status?: 'pending' | 'successful' | 'failed'; payer_name?: string | null; payer_email?: string | null; payer_phone?: string | null; provider_response?: Json; verified_at?: string | null }
        Update: { requirement_id?: string | null; provider_reference?: string | null; checkout_url?: string | null; status?: 'pending' | 'successful' | 'failed'; provider_response?: Json; verified_at?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      user_requirements: {
        Row: { id: string; user_id: string; requirement_id: string; status: RequirementStatus; note: string | null; document_id: string | null; response_text: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; requirement_id: string; status?: RequirementStatus; note?: string | null; document_id?: string | null; response_text?: string | null }
        Update: { status?: RequirementStatus; note?: string | null; document_id?: string | null; response_text?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      universities: {
        Row: { id: string; name: string; short_name: string; location: string; description: string; programmes: string; application_deadline: string | null; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id: string; name: string; short_name: string; location: string; description: string; programmes: string; application_deadline?: string | null; is_active?: boolean }
        Update: { name?: string; short_name?: string; location?: string; description?: string; programmes?: string; application_deadline?: string | null; is_active?: boolean }
        Relationships: Relationship[]
      }
      university_selections: {
        Row: { user_id: string; university_id: string; selected_at: string }
        Insert: { user_id: string; university_id: string; selected_at?: string }
        Update: { selected_at?: string }
        Relationships: Relationship[]
      }
      university_updates: {
        Row: { id: string; university_id: string | null; title: string; description: string; category: UpdateCategory; published_at: string; created_at: string; source_url: string | null; source_candidate_id: string | null }
        Insert: { id?: string; university_id?: string | null; title: string; description: string; category?: UpdateCategory; published_at?: string; source_url?: string | null; source_candidate_id?: string | null }
        Update: { university_id?: string | null; title?: string; description?: string; category?: UpdateCategory; published_at?: string; source_url?: string | null; source_candidate_id?: string | null }
        Relationships: Relationship[]
      }
      notifications: {
        Row: { id: string; user_id: string; type: string; title: string; body: string; href: string; read_at: string | null; created_at: string; dedupe_key: string | null }
        Insert: { id?: string; user_id: string; type: string; title: string; body: string; href?: string; read_at?: string | null; created_at?: string; dedupe_key?: string | null }
        Update: { read_at?: string | null }
        Relationships: Relationship[]
      }
      notification_preferences: {
        Row: { user_id: string; preferences: Json; updated_at: string }
        Insert: { user_id: string; preferences?: Json }
        Update: { preferences?: Json }
        Relationships: Relationship[]
      }
      system_notices: {
        Row: { id: string; title: string; body: string; is_active: boolean; created_at: string; updated_at: string }
        Insert: { id?: string; title: string; body: string; is_active?: boolean }
        Update: { title?: string; body?: string; is_active?: boolean }
        Relationships: Relationship[]
      }
      staff_messages: {
        Row: { id: string; sender_id: string; body: string; reply_to_id: string | null; created_at: string; edited_at: string | null }
        Insert: { id?: string; sender_id: string; body: string; reply_to_id?: string | null }
        Update: { body?: string; reply_to_id?: string | null; edited_at?: string | null }
        Relationships: Relationship[]
      }
      staff_message_versions: {
        Row: { id: number; message_id: string; body: string; version: number; created_at: string }
        Insert: { id?: number; message_id: string; body: string; version: number }
        Update: never
        Relationships: Relationship[]
      }
      guided_step_progress: {
        Row: { id: string; user_id: string; stage_id: string; completed: boolean; checked_items: Json; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; stage_id: string; completed?: boolean; checked_items?: Json; created_at?: string; updated_at?: string }
        Update: { completed?: boolean; checked_items?: Json; updated_at?: string }
        Relationships: Relationship[]
      }
      epin_orders: {
        Row: { id: string; user_id: string; request_id: string; variation_code: string; amount_kobo: number; profile_code_hash: string; profile_code_last4: string; phone_last4: string; status: string; provider_transaction_id: string | null; environment: string; provider_response: Json; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; request_id: string; variation_code: string; amount_kobo: number; profile_code_hash: string; profile_code_last4: string; phone_last4: string; status?: string; provider_transaction_id?: string | null; environment?: string; provider_response?: Json; created_at?: string; updated_at?: string }
        Update: { status?: string; provider_transaction_id?: string | null; provider_response?: Json; updated_at?: string }
        Relationships: Relationship[]
      }
      referral_codes: {
        Row: { user_id: string; code: string; created_at: string; updated_at: string }
        Insert: { user_id: string; code: string; created_at?: string; updated_at?: string }
        Update: { code?: string; updated_at?: string }
        Relationships: Relationship[]
      }
      referrals: {
        Row: { id: string; referrer_id: string; referred_user_id: string; referral_code: string; referred_phone_hash: string | null; referred_phone_last4: string | null; status: string; verified_at: string | null; paid_at: string | null; qualified_at: string | null; rejection_reason: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; referrer_id: string; referred_user_id: string; referral_code: string; referred_phone_hash?: string | null; referred_phone_last4?: string | null; status?: string; verified_at?: string | null; paid_at?: string | null; qualified_at?: string | null; rejection_reason?: string | null; created_at?: string; updated_at?: string }
        Update: { referred_phone_hash?: string | null; referred_phone_last4?: string | null; status?: string; verified_at?: string | null; paid_at?: string | null; qualified_at?: string | null; rejection_reason?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      referral_rewards: {
        Row: { id: string; referral_id: string; referrer_id: string; amount_kobo: number; status: string; network: string | null; claim_phone_hash: string | null; claim_phone_last4: string | null; provider_request_id: string | null; provider_transaction_id: string | null; environment: string; provider_response: Json; claimed_at: string | null; delivered_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; referral_id: string; referrer_id: string; amount_kobo?: number; status?: string; network?: string | null; claim_phone_hash?: string | null; claim_phone_last4?: string | null; provider_request_id?: string | null; provider_transaction_id?: string | null; environment?: string; provider_response?: Json; claimed_at?: string | null; delivered_at?: string | null; created_at?: string; updated_at?: string }
        Update: { status?: string; network?: string | null; claim_phone_hash?: string | null; claim_phone_last4?: string | null; provider_request_id?: string | null; provider_transaction_id?: string | null; environment?: string; provider_response?: Json; claimed_at?: string | null; delivered_at?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      schools: {
        Row: { id: string; name: string; contact_email: string; contact_phone: string | null; state: string | null; address: string | null; city: string | null; contact_name: string | null; whatsapp: string | null; school_type: string | null; website: string | null; estimated_final_year_students: number | null; profile_completed_at: string | null; verification_status: SchoolVerificationStatus; verification_reviewed_at: string | null; verification_review_note: string | null; price_per_student_kobo: number; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; contact_email: string; contact_phone?: string | null; state?: string | null; address?: string | null; city?: string | null; contact_name?: string | null; whatsapp?: string | null; school_type?: string | null; website?: string | null; estimated_final_year_students?: number | null; profile_completed_at?: string | null; verification_status?: SchoolVerificationStatus; verification_reviewed_at?: string | null; verification_review_note?: string | null; price_per_student_kobo?: number; status?: string; created_at?: string; updated_at?: string }
        Update: { name?: string; contact_email?: string; contact_phone?: string | null; state?: string | null; address?: string | null; city?: string | null; contact_name?: string | null; whatsapp?: string | null; school_type?: string | null; website?: string | null; estimated_final_year_students?: number | null; profile_completed_at?: string | null; verification_status?: SchoolVerificationStatus; verification_reviewed_at?: string | null; verification_review_note?: string | null; price_per_student_kobo?: number; status?: string; updated_at?: string }
        Relationships: Relationship[]
      }
      school_verifications: {
        Row: { id: string; school_id: string; submitted_by: string | null; ownership_type: string; approval_number: string | null; issuing_body: string | null; approval_expiry_date: string | null; cac_number: string | null; waec_centre_number: string | null; neco_centre_number: string | null; state_school_code: string | null; napps_id: string | null; notes: string | null; documents: Json; status: string; review_note: string | null; review_checklist: Json; reviewed_by: string | null; reviewed_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; school_id: string; submitted_by?: string | null; ownership_type: string; approval_number?: string | null; issuing_body?: string | null; approval_expiry_date?: string | null; cac_number?: string | null; waec_centre_number?: string | null; neco_centre_number?: string | null; state_school_code?: string | null; napps_id?: string | null; notes?: string | null; documents?: Json; status?: string; review_note?: string | null; review_checklist?: Json; reviewed_by?: string | null; reviewed_at?: string | null; created_at?: string; updated_at?: string }
        Update: { ownership_type?: string; approval_number?: string | null; issuing_body?: string | null; approval_expiry_date?: string | null; cac_number?: string | null; waec_centre_number?: string | null; neco_centre_number?: string | null; state_school_code?: string | null; napps_id?: string | null; notes?: string | null; documents?: Json; status?: string; review_note?: string | null; review_checklist?: Json; reviewed_by?: string | null; reviewed_at?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      school_members: {
        Row: { school_id: string; user_id: string; role: string; created_at: string }
        Insert: { school_id: string; user_id: string; role?: string; created_at?: string }
        Update: { role?: string }
        Relationships: Relationship[]
      }
      school_students: {
        Row: { id: string; school_id: string; email: string; full_name: string | null; user_id: string | null; status: string; created_at: string; updated_at: string }
        Insert: { id?: string; school_id: string; email: string; full_name?: string | null; user_id?: string | null; status?: string; created_at?: string; updated_at?: string }
        Update: { full_name?: string | null; user_id?: string | null; status?: string; updated_at?: string }
        Relationships: Relationship[]
      }
      school_invoices: {
        Row: { id: string; school_id: string; reference: string; student_count: number; price_per_student_kobo: number; amount_kobo: number; status: string; environment: string; provider_response: Json; paid_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; school_id: string; reference: string; student_count: number; price_per_student_kobo: number; amount_kobo: number; status?: string; environment?: string; provider_response?: Json; paid_at?: string | null; created_at?: string; updated_at?: string }
        Update: { status?: string; provider_response?: Json; paid_at?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      student_access: {
        Row: { user_id: string; source: string; school_id: string | null; status: string; granted_at: string; updated_at: string }
        Insert: { user_id: string; source: string; school_id?: string | null; status?: string; granted_at?: string; updated_at?: string }
        Update: { source?: string; school_id?: string | null; status?: string; granted_at?: string; updated_at?: string }
        Relationships: Relationship[]
      }
      news_sources: {
        Row: { institution_id: string; institution_name: string; institution_type: string; state: string; ownership: string; source_url: string | null; source_kind: string; verification_status: string; evidence: string; polling_enabled: boolean; health_status: string; last_checked_at: string | null; last_success_at: string | null; last_error: string | null; consecutive_failures: number; next_poll_at: string | null; etag: string | null; last_modified: string | null; created_at: string; updated_at: string }
        Insert: { institution_id: string; institution_name: string; institution_type: string; state?: string; ownership?: string; source_url?: string | null; source_kind?: string; verification_status?: string; evidence?: string; polling_enabled?: boolean; health_status?: string; last_checked_at?: string | null; last_success_at?: string | null; last_error?: string | null; consecutive_failures?: number; next_poll_at?: string | null; etag?: string | null; last_modified?: string | null; created_at?: string; updated_at?: string }
        Update: { institution_name?: string; institution_type?: string; state?: string; ownership?: string; source_url?: string | null; source_kind?: string; verification_status?: string; evidence?: string; polling_enabled?: boolean; health_status?: string; last_checked_at?: string | null; last_success_at?: string | null; last_error?: string | null; consecutive_failures?: number; next_poll_at?: string | null; etag?: string | null; last_modified?: string | null; updated_at?: string }
        Relationships: []
      }
      news_candidates: {
        Row: { id: string; institution_id: string; source_url: string; canonical_url: string; content_hash: string; title: string; summary: string; category: string; matched_keywords: string[]; published_at: string | null; status: string; discovered_at: string; reviewed_by: string | null; reviewed_at: string | null; university_update_id: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; institution_id: string; source_url: string; canonical_url: string; content_hash: string; title: string; summary?: string; category?: string; matched_keywords?: string[]; published_at?: string | null; status?: string; discovered_at?: string; reviewed_by?: string | null; reviewed_at?: string | null; university_update_id?: string | null; created_at?: string; updated_at?: string }
        Update: { title?: string; summary?: string; category?: string; status?: string; reviewed_by?: string | null; reviewed_at?: string | null; university_update_id?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      email_outbox: {
        Row: { id: string; user_id: string; university_update_id: string; to_email: string; subject: string; html_body: string; text_body: string; status: string; attempts: number; last_error: string | null; provider_message_id: string | null; next_attempt_at: string | null; sent_at: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; user_id: string; university_update_id: string; to_email: string; subject: string; html_body: string; text_body: string; status?: string; attempts?: number; last_error?: string | null; provider_message_id?: string | null; next_attempt_at?: string | null; sent_at?: string | null; created_at?: string; updated_at?: string }
        Update: { status?: string; attempts?: number; last_error?: string | null; provider_message_id?: string | null; next_attempt_at?: string | null; sent_at?: string | null; updated_at?: string }
        Relationships: Relationship[]
      }
      accredited_centres: {
        Row: { id: string; name: string; contact_name: string | null; phone: string; whatsapp: string | null; email: string | null; address: string; city: string; state: string; latitude: number | null; longitude: number | null; google_maps_url: string | null; services: string[]; notes: string | null; is_verified: boolean; is_active: boolean; sort_order: number; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; contact_name?: string | null; phone: string; whatsapp?: string | null; email?: string | null; address: string; city: string; state: string; latitude?: number | null; longitude?: number | null; google_maps_url?: string | null; services?: string[]; notes?: string | null; is_verified?: boolean; is_active?: boolean; sort_order?: number; created_at?: string; updated_at?: string }
        Update: { name?: string; contact_name?: string | null; phone?: string; whatsapp?: string | null; email?: string | null; address?: string; city?: string; state?: string; latitude?: number | null; longitude?: number | null; google_maps_url?: string | null; services?: string[]; notes?: string | null; is_verified?: boolean; is_active?: boolean; sort_order?: number; updated_at?: string }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_staff: { Args: { check_user_id?: string }; Returns: boolean }
      is_admin: { Args: { check_user_id?: string }; Returns: boolean }
      create_support_ticket: { Args: { ticket_subject: string; first_message: string; ticket_priority?: TicketPriority }; Returns: string }
      reply_support_ticket: { Args: { target_ticket_id: string; message_body: string; next_status?: TicketStatus | null; internal_message?: boolean }; Returns: string }
      review_document: { Args: { target_document_id: string; decision: ReviewStatus; notes?: string; message_to_applicant?: string }; Returns: string }
      register_uploaded_document: { Args: { document_kind: string; uploaded_name: string; object_path: string; content_type: string; content_size: number }; Returns: string }
      toggle_university_selection: { Args: { target_university_id: string }; Returns: boolean }
      create_university_update: { Args: { update_title: string; update_description: string; update_category?: UpdateCategory; target_university_id?: string | null }; Returns: string }
      send_staff_message: { Args: { message_body: string; reply_to_message_id?: string | null }; Returns: string }
      edit_staff_message: { Args: { target_message_id: string; replacement_body: string }; Returns: string }
      create_requirement: { Args: { requirement_title: string; requirement_subtitle: string; requirement_guidance: string; requirement_submission_type: 'file' | 'text' | 'both' | 'payment'; requirement_amount_kobo?: number | null }; Returns: string }
      update_requirement: { Args: { requirement_id: string; requirement_title: string; requirement_subtitle: string; requirement_guidance: string; requirement_submission_type: 'file' | 'text' | 'both' | 'payment'; requirement_amount_kobo?: number | null }; Returns: string }
      reorder_requirements: { Args: { requirement_ids: string[] }; Returns: void }
      delete_requirement: { Args: { requirement_id: string }; Returns: string }
      submit_requirement_text: { Args: { target_requirement_id: string; submitted_text: string }; Returns: string }
    }
    Enums: {
      app_role: AppRole
      ticket_status: TicketStatus
      ticket_priority: TicketPriority
      review_status: ReviewStatus
      application_status: ApplicationStatus
      requirement_status: RequirementStatus
      update_category: UpdateCategory
      payment_status: PaymentStatus
    }
    CompositeTypes: Record<string, never>
  }
}

export type TableRow<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type TableInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
