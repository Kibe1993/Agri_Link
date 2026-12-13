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
          notification_type: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event";
          related_entity_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          title: string;
          message: string;
          notification_type: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event";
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
      check_rate_limit: {
        Args: {
          p_identifier: string;
          p_endpoint: string;
          p_max: number;
          p_window_minutes: number;
        };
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
      notification_type_enum: "listing_submitted" | "payment_confirmed" | "moderation_approved" | "moderation_rejected" | "corrections_requested" | "listing_expiry" | "renewal" | "account_event";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type DatabaseRow<T> = T extends { Row: infer R } ? R : never;
export type DatabaseInsert<T> = T extends { Insert: infer I } ? I : never;
export type DatabaseUpdate<T> = T extends { Update: infer U } ? U : never;