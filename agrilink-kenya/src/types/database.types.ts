export type Database = {
  public: {
    Tables: {
      county: {
        Row: {
          id: string;
          name: string;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profile: {
        Row: {
          id: string;
          clerk_user_id: string;
          full_name: string | null;
          phone_number: string | null;
          email: string | null;
          profile_image_url: string | null;
          county_id: string | null;
          locality: string | null;
          account_type: "individual" | "business" | "service_provider";
          is_active: boolean;
          onboarding_completed: boolean;
          notification_preferences: Record<string, unknown>;
          geo_entity_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clerk_user_id: string;
          full_name?: string | null;
          phone_number?: string | null;
          email?: string | null;
          profile_image_url?: string | null;
          county_id?: string | null;
          locality?: string | null;
          account_type?: "individual" | "business" | "service_provider";
          is_active?: boolean;
          onboarding_completed?: boolean;
          notification_preferences?: Record<string, unknown>;
          geo_entity_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clerk_user_id?: string;
          full_name?: string | null;
          phone_number?: string | null;
          email?: string | null;
          profile_image_url?: string | null;
          county_id?: string | null;
          locality?: string | null;
          account_type?: "individual" | "business" | "service_provider";
          is_active?: boolean;
          onboarding_completed?: boolean;
          notification_preferences?: Record<string, unknown>;
          geo_entity_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_capability: {
        Row: {
          id: string;
          profile_id: string;
          capability: "buyer" | "individual_seller" | "business_seller" | "service_provider";
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          capability: "buyer" | "individual_seller" | "business_seller" | "service_provider";
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          capability?: "buyer" | "individual_seller" | "business_seller" | "service_provider";
          created_at?: string;
        };
        Relationships: [];
      };
      business_profile: {
        Row: {
          id: string;
          profile_id: string;
          business_name: string;
          business_description: string | null;
          business_logo_url: string | null;
          business_phone: string | null;
          business_email: string | null;
          business_location: string | null;
          business_type: string | null;
          verification_status: "pending" | "verified" | "rejected";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          business_name: string;
          business_description?: string | null;
          business_logo_url?: string | null;
          business_phone?: string | null;
          business_email?: string | null;
          business_location?: string | null;
          business_type?: string | null;
          verification_status?: "pending" | "verified" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          business_name?: string;
          business_description?: string | null;
          business_logo_url?: string | null;
          business_phone?: string | null;
          business_email?: string | null;
          business_location?: string | null;
          business_type?: string | null;
          verification_status?: "pending" | "verified" | "rejected";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      category: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          parent_id: string | null;
          image_url: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          parent_id?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          parent_id?: string | null;
          image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      category_attribute: {
        Row: {
          id: string;
          category_id: string;
          attribute_name: string;
          attribute_key: string;
          data_type: "text" | "number" | "select" | "boolean";
          is_required: boolean;
          is_filterable: boolean;
          options: unknown | null;
          sort_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          category_id: string;
          attribute_name: string;
          attribute_key: string;
          data_type: "text" | "number" | "select" | "boolean";
          is_required?: boolean;
          is_filterable?: boolean;
          options?: unknown | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          category_id?: string;
          attribute_name?: string;
          attribute_key?: string;
          data_type?: "text" | "number" | "select" | "boolean";
          is_required?: boolean;
          is_filterable?: boolean;
          options?: unknown | null;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      listing: {
        Row: {
          id: string;
          seller_profile_id: string;
          business_profile_id: string | null;
          category_id: string;
          location_id: string | null;
          geo_point: string | null;
          geo_entity_id: string | null;
          title: string;
          slug: string;
          reference: string;
          description: string | null;
          price: number;
          currency: string;
          price_unit: string | null;
          quantity_available: number | null;
          quantity_unit: string | null;
          condition: "new" | "used" | "refurbished" | "not_applicable";
          attributes: Record<string, unknown>;
          status: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          moderation_status: "pending_review" | "approved" | "rejected" | "corrections_requested" | null;
          is_featured: boolean;
          published_at: string | null;
          expires_at: string | null;
          sold_at: string | null;
          last_availability_confirmed_at: string | null;
          views_count: number;
          contact_preferences: Record<string, unknown>;
          expiry_warning_sent: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          seller_profile_id: string;
          business_profile_id?: string | null;
          category_id: string;
          location_id?: string | null;
          geo_point?: string | null;
          geo_entity_id?: string | null;
          title: string;
          slug: string;
          reference: string;
          description?: string | null;
          price?: number;
          currency?: string;
          price_unit?: string | null;
          quantity_available?: number | null;
          quantity_unit?: string | null;
          condition?: "new" | "used" | "refurbished" | "not_applicable";
          attributes?: Record<string, unknown>;
          status?: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          moderation_status?: "pending_review" | "approved" | "rejected" | "corrections_requested";
          is_featured?: boolean;
          published_at?: string | null;
          expires_at?: string | null;
          sold_at?: string | null;
          last_availability_confirmed_at?: string | null;
          views_count?: number;
          contact_preferences?: Record<string, unknown>;
          expiry_warning_sent?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          seller_profile_id?: string;
          business_profile_id?: string | null;
          category_id?: string;
          location_id?: string | null;
          geo_point?: string | null;
          geo_entity_id?: string | null;
          title?: string;
          slug?: string;
          reference?: string;
          description?: string | null;
          price?: number;
          currency?: string;
          price_unit?: string | null;
          quantity_available?: number | null;
          quantity_unit?: string | null;
          condition?: "new" | "used" | "refurbished" | "not_applicable";
          attributes?: Record<string, unknown>;
          status?: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          moderation_status?: "pending_review" | "approved" | "rejected" | "corrections_requested";
          is_featured?: boolean;
          published_at?: string | null;
          expires_at?: string | null;
          sold_at?: string | null;
          last_availability_confirmed_at?: string | null;
          views_count?: number;
          contact_preferences?: Record<string, unknown>;
          expiry_warning_sent?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      listing_image: {
        Row: {
          id: string;
          listing_id: string;
          storage_path: string;
          image_url: string | null;
          thumbnail_url: string | null;
          display_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          storage_path: string;
          image_url?: string | null;
          thumbnail_url?: string | null;
          display_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          storage_path?: string;
          image_url?: string | null;
          thumbnail_url?: string | null;
          display_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };

      listing_status_history: {
        Row: {
          id: string;
          listing_id: string;
          from_status: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended" | null;
          to_status: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          changed_by: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          from_status?: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended" | null;
          to_status: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          changed_by: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          from_status?: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended" | null;
          to_status?: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
          changed_by?: string;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };

      payment: {
        Row: {
          id: string;
          profile_id: string;
          listing_id: string | null;
          amount: number;
          currency: string;
          status: "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
          payment_purpose: "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";
          provider_receipt_number: string | null;
          provider_checkout_id: string | null;
          failure_reason: string | null;
          metadata: Record<string, unknown>;
          fulfilment_status: "pending" | "fulfilled" | "failed";
          pricing_snapshot: Record<string, unknown> | null;
          idempotency_key: string | null;
          phone: string | null;
          confirmed_at: string | null;
          provider_request_id: string | null;
          payment_provider: string;
          correlation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          listing_id?: string | null;
          amount: number;
          currency?: string;
          status?: "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
          payment_purpose: "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";
          provider_receipt_number?: string | null;
          provider_checkout_id?: string | null;
          failure_reason?: string | null;
          metadata?: Record<string, unknown>;
          fulfilment_status?: "pending" | "fulfilled" | "failed";
          pricing_snapshot?: Record<string, unknown> | null;
          idempotency_key?: string | null;
          phone?: string | null;
          confirmed_at?: string | null;
          provider_request_id?: string | null;
          payment_provider?: string;
          correlation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          listing_id?: string | null;
          amount?: number;
          currency?: string;
          status?: "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
          payment_purpose?: "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";
          provider_receipt_number?: string | null;
          provider_checkout_id?: string | null;
          failure_reason?: string | null;
          metadata?: Record<string, unknown>;
          fulfilment_status?: "pending" | "fulfilled" | "failed";
          pricing_snapshot?: Record<string, unknown> | null;
          idempotency_key?: string | null;
          phone?: string | null;
          confirmed_at?: string | null;
          provider_request_id?: string | null;
          payment_provider?: string;
          correlation_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      callback_event: {
        Row: {
          id: string;
          payment_id: string | null;
          provider_checkout_id: string | null;
          payload_hash: string;
          raw_payload: Record<string, unknown>;
          verified: boolean;
          result_code: string | null;
          result_desc: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          payment_id?: string | null;
          provider_checkout_id?: string | null;
          payload_hash: string;
          raw_payload: Record<string, unknown>;
          verified?: boolean;
          result_code?: string | null;
          result_desc?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          payment_id?: string | null;
          provider_checkout_id?: string | null;
          payload_hash?: string;
          raw_payload?: Record<string, unknown>;
          verified?: boolean;
          result_code?: string | null;
          result_desc?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      listing_credit: {
        Row: {
          id: string;
          profile_id: string;
          payment_id: string;
          credits_purchased: number;
          credits_remaining: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          payment_id: string;
          credits_purchased: number;
          credits_remaining?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          payment_id?: string;
          credits_purchased?: number;
          credits_remaining?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      credit_transaction: {
        Row: {
          id: string;
          credit_id: string;
          listing_id: string | null;
          transaction_type: "purchase" | "consumption" | "refund";
          amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          credit_id: string;
          listing_id?: string | null;
          transaction_type: "purchase" | "consumption" | "refund";
          amount: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          credit_id?: string;
          listing_id?: string | null;
          transaction_type?: "purchase" | "consumption" | "refund";
          amount?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      pricing_config: {
        Row: {
          id: string;
          key: string;
          value: number;
          description: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value: number;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          value?: number;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          id: string;
          admin_clerk_user_id: string;
          action: string;
          entity_type: string;
          entity_id: string;
          details: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_clerk_user_id: string;
          action: string;
          entity_type: string;
          entity_id: string;
          details?: Record<string, unknown>;
          created_at?: string;
        };
        Update: {
          id?: string;
          admin_clerk_user_id?: string;
          action?: string;
          entity_type?: string;
          entity_id?: string;
          details?: Record<string, unknown>;
          created_at?: string;
        };
        Relationships: [];
      };
      buyer_request: {
        Row: {
          id: string;
          profile_id: string;
          category_id: string;
          title: string;
          description: string | null;
          quantity: number | null;
          quantity_unit: string | null;
          minimum_budget: number | null;
          maximum_budget: number | null;
          county_id: string | null;
          locality: string | null;
          status: "active" | "paused" | "fulfilled" | "expired" | "deleted";
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          category_id: string;
          title: string;
          description?: string | null;
          quantity?: number | null;
          quantity_unit?: string | null;
          minimum_budget?: number | null;
          maximum_budget?: number | null;
          county_id?: string | null;
          locality?: string | null;
          status?: "active" | "paused" | "fulfilled" | "expired" | "deleted";
          expires_at: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          category_id?: string;
          title?: string;
          description?: string | null;
          quantity?: number | null;
          quantity_unit?: string | null;
          minimum_budget?: number | null;
          maximum_budget?: number | null;
          county_id?: string | null;
          locality?: string | null;
          status?: "active" | "paused" | "fulfilled" | "expired" | "deleted";
          expires_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      favorite: {
        Row: {
          id: string;
          profile_id: string;
          listing_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          listing_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          listing_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      contact_event: {
        Row: {
          id: string;
          listing_id: string;
          buyer_profile_id: string | null;
          contact_method: "telephone" | "whatsapp";
          visitor_identifier: string;
          visitor_key: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          buyer_profile_id?: string | null;
          contact_method: "telephone" | "whatsapp";
          visitor_identifier: string;
          visitor_key?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          buyer_profile_id?: string | null;
          contact_method?: "telephone" | "whatsapp";
          visitor_identifier?: string;
          visitor_key?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      listing_view: {
        Row: {
          id: string;
          listing_id: string;
          viewer_profile_id: string | null;
          visitor_identifier: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          viewer_profile_id?: string | null;
          visitor_identifier: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          viewer_profile_id?: string | null;
          visitor_identifier?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      notification: {
        Row: {
          id: string;
          profile_id: string;
          title: string;
          message: string;
          notification_type: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event" | "saved_search_match";
          related_entity_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          title: string;
          message: string;
          notification_type: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event" | "saved_search_match";
          related_entity_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string;
          title?: string;
          message?: string;
          notification_type?: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event";
          related_entity_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      pending_upload: {
        Row: {
          id: string;
          listing_id: string;
          profile_id: string;
          storage_path: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          profile_id: string;
          storage_path: string;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          profile_id?: string;
          storage_path?: string;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      report: {
        Row: {
          id: string;
          listing_id: string;
          reporter_profile_id: string;
          reason: "inaccurate_description" | "prohibited_item" | "spam_or_fraud" | "inappropriate_content" | "price_manipulation" | "counterfeit_goods" | "other";
          description: string;
          status: "open" | "assigned" | "resolved" | "dismissed";
          assigned_to: string | null;
          resolution_note: string | null;
          created_at: string;
          updated_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          listing_id: string;
          reporter_profile_id: string;
          reason: "inaccurate_description" | "prohibited_item" | "spam_or_fraud" | "inappropriate_content" | "price_manipulation" | "counterfeit_goods" | "other";
          description: string;
          status?: "open" | "assigned" | "resolved" | "dismissed";
          assigned_to?: string | null;
          resolution_note?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          listing_id?: string;
          reporter_profile_id?: string;
          reason?: "inaccurate_description" | "prohibited_item" | "spam_or_fraud" | "inappropriate_content" | "price_manipulation" | "counterfeit_goods" | "other";
          description?: string;
          status?: "open" | "assigned" | "resolved" | "dismissed";
          assigned_to?: string | null;
          resolution_note?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      support_ticket: {
        Row: {
          id: string;
          requester_profile_id: string;
          subject: string;
          description: string;
          status: "open" | "in_progress" | "resolved" | "closed";
          assigned_to: string | null;
          created_at: string;
          updated_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          requester_profile_id: string;
          subject: string;
          description: string;
          status?: "open" | "in_progress" | "resolved" | "closed";
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          requester_profile_id?: string;
          subject?: string;
          description?: string;
          status?: "open" | "in_progress" | "resolved" | "closed";
          assigned_to?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      ui_backend_alignment: {
        Row: {
          id: string;
          control_identifier: string;
          control_type: "button" | "form" | "filter" | "search_field" | "sort_control" | "pagination" | "dashboard_statistic" | "admin_action" | "link";
          alignment_status: "fully_functional" | "visually_present_non_functional" | "functional_no_ui" | "backend_no_ui" | "decorative";
          backend_operation: string | null;
          evidence: string;
          remediation_action: string | null;
          audit_run_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          control_identifier: string;
          control_type: "button" | "form" | "filter" | "search_field" | "sort_control" | "pagination" | "dashboard_statistic" | "admin_action" | "link";
          alignment_status: "fully_functional" | "visually_present_non_functional" | "functional_no_ui" | "backend_no_ui" | "decorative";
          backend_operation?: string | null;
          evidence: string;
          remediation_action?: string | null;
          audit_run_id?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          control_identifier?: string;
          control_type?: "button" | "form" | "filter" | "search_field" | "sort_control" | "pagination" | "dashboard_statistic" | "admin_action" | "link";
          alignment_status?: "fully_functional" | "visually_present_non_functional" | "functional_no_ui" | "backend_no_ui" | "decorative";
          backend_operation?: string | null;
          evidence?: string;
          remediation_action?: string | null;
          audit_run_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };

      integration_audit_result: {
        Row: {
          id: string;
          persona: "buyer" | "seller" | "administrator";
          workflow_name: string;
          workflow_steps: unknown[];
          pass_status: "pass" | "fail" | "partial";
          failure_point: string | null;
          failure_reason: string | null;
          verified_at: string;
          audit_run_id: string;
        };
        Insert: {
          id?: string;
          persona: "buyer" | "seller" | "administrator";
          workflow_name: string;
          workflow_steps?: unknown[];
          pass_status: "pass" | "fail" | "partial";
          failure_point?: string | null;
          failure_reason?: string | null;
          verified_at?: string;
          audit_run_id: string;
        };
        Update: {
          id?: string;
          persona?: "buyer" | "seller" | "administrator";
          workflow_name?: string;
          workflow_steps?: unknown[];
          pass_status?: "pass" | "fail" | "partial";
          failure_point?: string | null;
          failure_reason?: string | null;
          verified_at?: string;
          audit_run_id?: string;
        };
        Relationships: [];
      };

      geographical_entity: {
        Row: {
          id: string;
          entity_type: "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality";
          name: string;
          slug: string;
          parent_id: string | null;
          geo_point: string | null;
          is_verified: boolean;
          aliases: string[];
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          entity_type: "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality";
          name: string;
          slug: string;
          parent_id?: string | null;
          geo_point?: string | null;
          is_verified?: boolean;
          aliases?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          entity_type?: "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality";
          name?: string;
          slug?: string;
          parent_id?: string | null;
          geo_point?: string | null;
          is_verified?: boolean;
          aliases?: string[];
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };

      nl_search_interpretation: {
        Row: {
          id: string;
          buyer_profile_id: string | null;
          raw_phrase: string;
          interpreted_filters: Record<string, unknown>;
          interpretation_confidence: number;
          is_confirmed: boolean;
          fallback_used: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_profile_id?: string | null;
          raw_phrase: string;
          interpreted_filters?: Record<string, unknown>;
          interpretation_confidence?: number;
          is_confirmed?: boolean;
          fallback_used?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_profile_id?: string | null;
          raw_phrase?: string;
          interpreted_filters?: Record<string, unknown>;
          interpretation_confidence?: number;
          is_confirmed?: boolean;
          fallback_used?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      recommendation_weight: {
        Row: {
          id: string;
          weight_key: "category_match" | "geographic_relevance" | "attribute_compatibility" | "price_compatibility" | "listing_freshness" | "seller_reliability";
          weight_value: number;
          updated_by: string | null;
          updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          weight_key: "category_match" | "geographic_relevance" | "attribute_compatibility" | "price_compatibility" | "listing_freshness" | "seller_reliability";
          weight_value: number;
          updated_by?: string | null;
          updated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          weight_key?: "category_match" | "geographic_relevance" | "attribute_compatibility" | "price_compatibility" | "listing_freshness" | "seller_reliability";
          weight_value?: number;
          updated_by?: string | null;
          updated_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      recommendation: {
        Row: {
          id: string;
          buyer_profile_id: string;
          listing_id: string;
          source: "search_result" | "discovery_feed" | "saved_search_match" | "related_category";
          relevance_score: number;
          explanation: string | null;
          is_dismissed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_profile_id: string;
          listing_id: string;
          source: "search_result" | "discovery_feed" | "saved_search_match" | "related_category";
          relevance_score: number;
          explanation?: string | null;
          is_dismissed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_profile_id?: string;
          listing_id?: string;
          source?: "search_result" | "discovery_feed" | "saved_search_match" | "related_category";
          relevance_score?: number;
          explanation?: string | null;
          is_dismissed?: boolean;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "recommendation_buyer_profile_id_fkey"; columns: ["buyer_profile_id"]; referencedRelation: "profile"; referencedColumns: ["id"] },
          { foreignKeyName: "recommendation_listing_id_fkey"; columns: ["listing_id"]; referencedRelation: "listing"; referencedColumns: ["id"] },
        ];
      };
      recommendation_feedback: {
        Row: {
          id: string;
          buyer_profile_id: string;
          listing_id: string;
          feedback_type: "dismissed" | "not_relevant" | "useful";
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_profile_id: string;
          listing_id: string;
          feedback_type: "dismissed" | "not_relevant" | "useful";
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_profile_id?: string;
          listing_id?: string;
          feedback_type?: "dismissed" | "not_relevant" | "useful";
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "recommendation_feedback_buyer_profile_id_fkey"; columns: ["buyer_profile_id"]; referencedRelation: "profile"; referencedColumns: ["id"] },
          { foreignKeyName: "recommendation_feedback_listing_id_fkey"; columns: ["listing_id"]; referencedRelation: "listing"; referencedColumns: ["id"] },
        ];
      };
      category_relationship: {
        Row: {
          id: string;
          source_category_id: string;
          target_category_id: string;
          relationship_type: "directional" | "bidirectional";
          display_label: string;
          sort_order: number;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          source_category_id: string;
          target_category_id: string;
          relationship_type?: "directional" | "bidirectional";
          display_label?: string;
          sort_order?: number;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          source_category_id?: string;
          target_category_id?: string;
          relationship_type?: "directional" | "bidirectional";
          display_label?: string;
          sort_order?: number;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: "category_relationship_source_category_id_fkey"; columns: ["source_category_id"]; referencedRelation: "category"; referencedColumns: ["id"] },
          { foreignKeyName: "category_relationship_target_category_id_fkey"; columns: ["target_category_id"]; referencedRelation: "category"; referencedColumns: ["id"] },
        ];
      };
      behavioural_event: {
        Row: {
          id: string;
          buyer_profile_id: string;
          event_type: "search_executed" | "filters_selected" | "listing_viewed" | "listing_saved" | "seller_contacted" | "enquiry_made" | "negative_feedback" | "recommendation_dismissed";
          event_context: Record<string, unknown>;
          is_explicit: boolean;
          decayed_weight: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_profile_id: string;
          event_type: "search_executed" | "filters_selected" | "listing_viewed" | "listing_saved" | "seller_contacted" | "enquiry_made" | "negative_feedback" | "recommendation_dismissed";
          event_context?: Record<string, unknown>;
          is_explicit?: boolean;
          decayed_weight?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_profile_id?: string;
          event_type?: "search_executed" | "filters_selected" | "listing_viewed" | "listing_saved" | "seller_contacted" | "enquiry_made" | "negative_feedback" | "recommendation_dismissed";
          event_context?: Record<string, unknown>;
          is_explicit?: boolean;
          decayed_weight?: number;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "behavioural_event_buyer_profile_id_fkey"; columns: ["buyer_profile_id"]; referencedRelation: "profile"; referencedColumns: ["id"] },
        ];
      };
      saved_search: {
        Row: {
          id: string;
          buyer_profile_id: string;
          name: string;
          search_criteria: Record<string, unknown>;
          preferences: Record<string, unknown>;
          alert_frequency: "instant" | "daily" | "weekly" | "disabled";
          is_paused: boolean;
          criteria_hash: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          buyer_profile_id: string;
          name: string;
          search_criteria?: Record<string, unknown>;
          preferences?: Record<string, unknown>;
          alert_frequency?: "instant" | "daily" | "weekly" | "disabled";
          is_paused?: boolean;
          criteria_hash: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          buyer_profile_id?: string;
          name?: string;
          search_criteria?: Record<string, unknown>;
          preferences?: Record<string, unknown>;
          alert_frequency?: "instant" | "daily" | "weekly" | "disabled";
          is_paused?: boolean;
          criteria_hash?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: "saved_search_buyer_profile_id_fkey"; columns: ["buyer_profile_id"]; referencedRelation: "profile"; referencedColumns: ["id"] },
        ];
      };
      saved_search_match: {
        Row: {
          id: string;
          saved_search_id: string;
          listing_id: string;
          relevance_score: number | null;
          explanation: string | null;
          notification_sent: boolean;
          notified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          saved_search_id: string;
          listing_id: string;
          relevance_score?: number | null;
          explanation?: string | null;
          notification_sent?: boolean;
          notified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          saved_search_id?: string;
          listing_id?: string;
          relevance_score?: number | null;
          explanation?: string | null;
          notification_sent?: boolean;
          notified_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: "saved_search_match_saved_search_id_fkey"; columns: ["saved_search_id"]; referencedRelation: "saved_search"; referencedColumns: ["id"] },
          { foreignKeyName: "saved_search_match_listing_id_fkey"; columns: ["listing_id"]; referencedRelation: "listing"; referencedColumns: ["id"] },
        ];
      };
      saved_search_match_queue: {
        Row: {
          id: string;
          listing_id: string;
          enqueued_at: string;
          processed_at: string | null;
        };
        Insert: {
          id?: string;
          listing_id: string;
          enqueued_at?: string;
          processed_at?: string | null;
        };
        Update: {
          id?: string;
          listing_id?: string;
          enqueued_at?: string;
          processed_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: "saved_search_match_queue_listing_id_fkey"; columns: ["listing_id"]; referencedRelation: "listing"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      fulfil_payment: {
        Args: { p_payment_id: string };
        Returns: void;
      };
      consume_credit_atomic: {
        Args: { p_profile_id: string; p_listing_id: string };
        Returns: string;
      };
      transition_listing_status: {
        Args: {
          p_listing_id: string;
          p_new_status: string;
          p_actor: string;
          p_reason?: string | null;
        };
        Returns: string;
      };
      promote_next_primary: {
        Args: { p_listing_id: string };
        Returns: void;
      };
      promote_primary: {
        Args: { p_listing_id: string; p_image_id: string };
        Returns: void;
      };
      cleanup_expired_pending_uploads: {
        Args: Record<string, never>;
        Returns: void;
      };
      get_admin_overview: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      search_listings: {
        Args: {
          p_query?: string | null;
          p_category_id?: string | null;
          p_subcategory_id?: string | null;
          p_county?: string | null;
          p_locality?: string | null;
          p_min_price?: number | null;
          p_max_price?: number | null;
          p_seller_type?: string | null;
          p_condition?: string | null;
          p_sort?: string | null;
          p_page?: number | null;
          p_page_size?: number | null;
        };
        Returns: unknown;
      };
      increment_listing_views: {
        Args: { p_listing_id: string };
        Returns: void;
      };
      recommend_listings: {
        Args: {
          p_category_id?: string | null;
          p_subcategory_id?: string | null;
          p_attributes?: Record<string, unknown> | null;
          p_min_price?: number | null;
          p_max_price?: number | null;
          p_location_id?: string | null;
          p_radius_km?: number | null;
          p_origin?: string | null;
          p_buyer_profile_id?: string | null;
          p_exclude_listing_ids?: string[] | null;
          p_limit?: number | null;
          p_offset?: number | null;
        };
        Returns: unknown;
      };
      check_rate_limit: {
        Args: {
          p_identifier: string;
          p_endpoint: string;
          p_max: number;
          p_window_minutes: number;
        };
        Returns: unknown;
      };
      apply_behavioural_decay: {
        Args: { p_half_life_days?: number; p_retention_days?: number };
        Returns: number;
      };
      match_listings_for_saved_search: {
        Args: { p_saved_search_id: string };
        Returns: unknown;
      };
      match_saved_searches_for_listing: {
        Args: { p_listing_id: string };
        Returns: number;
      };
      get_discovery_feed: {
        Args: { p_buyer_profile_id: string; p_limit?: number; p_offset?: number };
        Returns: unknown;
      };
    };
    Enums: {
      account_type_enum: "individual" | "business" | "service_provider";
      capability_enum: "buyer" | "individual_seller" | "business_seller" | "service_provider";
      verification_status_enum: "pending" | "verified" | "rejected";
      attribute_data_type_enum: "text" | "number" | "select" | "boolean";
      listing_status_enum: "draft" | "awaiting_payment" | "payment_processing" | "pending_review" | "corrections_requested" | "active" | "rejected" | "sold" | "expired" | "paused" | "suspended";
      moderation_status_enum: "pending_review" | "approved" | "rejected" | "corrections_requested";
      listing_condition_enum: "new" | "used" | "refurbished" | "not_applicable";
      payment_status_enum: "initiated" | "pending" | "successful" | "failed" | "cancelled" | "reversed";
      payment_purpose_enum: "listing_fee" | "credit_bundle" | "featured_upgrade" | "business_subscription" | "renewal";
      credit_transaction_type_enum: "purchase" | "consumption" | "refund" | "administrative_adjustment";
      fulfilment_status_enum: "pending" | "fulfilled" | "failed";
      report_status_enum: "open" | "assigned" | "resolved" | "dismissed";
      report_reason_enum: "inaccurate_description" | "prohibited_item" | "spam_or_fraud" | "inappropriate_content" | "price_manipulation" | "counterfeit_goods" | "other";
      support_ticket_status_enum: "open" | "in_progress" | "resolved" | "closed";
      notification_type_enum: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event" | "saved_search_match";
      ui_control_type_enum: "button" | "form" | "filter" | "search_field" | "sort_control" | "pagination" | "dashboard_statistic" | "admin_action" | "link";
      ui_alignment_status_enum: "fully_functional" | "visually_present_non_functional" | "functional_no_ui" | "backend_no_ui" | "decorative";
      geo_entity_type_enum: "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality";
      alert_frequency_enum: "instant" | "daily" | "weekly" | "disabled";
      audit_persona_enum: "buyer" | "seller" | "administrator";
      audit_pass_status_enum: "pass" | "fail" | "partial";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type DatabaseRow<T> = T extends { Row: infer R } ? R : never;
export type DatabaseInsert<T> = T extends { Insert: infer I } ? I : never;
export type DatabaseUpdate<T> = T extends { Update: infer U } ? U : never;