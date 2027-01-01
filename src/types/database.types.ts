export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_bypass_audit: {
        Row: {
          admin_profile_id: string
          bypass_type: string
          created_at: string
          id: string
          listing_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          admin_profile_id: string
          bypass_type: string
          created_at?: string
          id?: string
          listing_id: string
          reason: string
        }
        Update: {
          admin_profile_id?: string
          bypass_type?: string
          created_at?: string
          id?: string
          listing_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_bypass_audit_admin_profile_id_fkey"
            columns: ["admin_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_bypass_audit_admin_profile_id_fkey"
            columns: ["admin_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_bypass_audit_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_bypass_audit_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          admin_clerk_user_id: string
          created_at: string
          details: NonNullable<Json>
          entity_id: string
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_clerk_user_id: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id: string
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_clerk_user_id?: string
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      behavioural_event: {
        Row: {
          buyer_profile_id: string
          created_at: string
          decayed_weight: number
          event_context: NonNullable<Json>
          event_type: Database["public"]["Enums"]["behavioural_event_type_enum"]
          id: string
          is_explicit: boolean
        }
        ComputedFields: never
        Insert: {
          buyer_profile_id: string
          created_at?: string
          decayed_weight?: number
          event_context?: NonNullable<Json>
          event_type: Database["public"]["Enums"]["behavioural_event_type_enum"]
          id?: string
          is_explicit?: boolean
        }
        Update: {
          buyer_profile_id?: string
          created_at?: string
          decayed_weight?: number
          event_context?: NonNullable<Json>
          event_type?: Database["public"]["Enums"]["behavioural_event_type_enum"]
          id?: string
          is_explicit?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "behavioural_event_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "behavioural_event_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      bracket_token_rate: {
        Row: {
          activity: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id: string
          created_at: string
          credit_cost: number
          currency: string
          id: string
          is_active: boolean
          token_rate: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id: string
          created_at?: string
          credit_cost?: number
          currency?: string
          id?: string
          is_active?: boolean
          token_rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activity?: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id?: string
          created_at?: string
          credit_cost?: number
          currency?: string
          id?: string
          is_active?: boolean
          token_rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bracket_token_rate_bracket_id_fkey"
            columns: ["bracket_id"]
            isOneToOne: false
            referencedRelation: "commercial_pricing_bracket"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_token_rate_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_token_rate_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      business_profile: {
        Row: {
          business_description: string | null
          business_email: string | null
          business_location: string | null
          business_logo_url: string | null
          business_name: string
          business_phone: string | null
          business_type: string | null
          created_at: string
          id: string
          organisation_id: string | null
          profile_id: string
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status_enum"]
        }
        ComputedFields: never
        Insert: {
          business_description?: string | null
          business_email?: string | null
          business_location?: string | null
          business_logo_url?: string | null
          business_name: string
          business_phone?: string | null
          business_type?: string | null
          created_at?: string
          id?: string
          organisation_id?: string | null
          profile_id: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status_enum"]
        }
        Update: {
          business_description?: string | null
          business_email?: string | null
          business_location?: string | null
          business_logo_url?: string | null
          business_name?: string
          business_phone?: string | null
          business_type?: string | null
          created_at?: string
          id?: string
          organisation_id?: string | null
          profile_id?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "business_profile_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      buyer_request: {
        Row: {
          category_id: string
          county_id: string | null
          created_at: string
          description: string | null
          expires_at: string
          id: string
          locality: string | null
          maximum_budget: number | null
          minimum_budget: number | null
          profile_id: string
          quantity: number | null
          quantity_unit: string | null
          status: Database["public"]["Enums"]["buyer_request_status_enum"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          county_id?: string | null
          created_at?: string
          description?: string | null
          expires_at: string
          id?: string
          locality?: string | null
          maximum_budget?: number | null
          minimum_budget?: number | null
          profile_id: string
          quantity?: number | null
          quantity_unit?: string | null
          status?: Database["public"]["Enums"]["buyer_request_status_enum"]
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          county_id?: string | null
          created_at?: string
          description?: string | null
          expires_at?: string
          id?: string
          locality?: string | null
          maximum_budget?: number | null
          minimum_budget?: number | null
          profile_id?: string
          quantity?: number | null
          quantity_unit?: string | null
          status?: Database["public"]["Enums"]["buyer_request_status_enum"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_request_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buyer_request_county_id_fkey"
            columns: ["county_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buyer_request_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buyer_request_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      callback_event: {
        Row: {
          created_at: string
          id: string
          payload_hash: string
          payment_id: string | null
          provider_checkout_id: string | null
          raw_payload: NonNullable<Json>
          result_code: string | null
          result_desc: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          payload_hash: string
          payment_id?: string | null
          provider_checkout_id?: string | null
          raw_payload: NonNullable<Json>
          result_code?: string | null
          result_desc?: string | null
          verified?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          payload_hash?: string
          payment_id?: string | null
          provider_checkout_id?: string | null
          raw_payload?: NonNullable<Json>
          result_code?: string | null
          result_desc?: string | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "callback_event_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment"
            referencedColumns: ["id"]
          },
        ]
      }
      category: {
        Row: {
          applicable_offering_family: Database["public"]["Enums"]["offering_family_enum"]
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          listing_type: string
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          applicable_offering_family?: Database["public"]["Enums"]["offering_family_enum"]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          listing_type?: string
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          applicable_offering_family?: Database["public"]["Enums"]["offering_family_enum"]
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          listing_type?: string
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "category_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
        ]
      }
      category_attribute: {
        Row: {
          attribute_key: string
          attribute_name: string
          category_id: string
          data_type: Database["public"]["Enums"]["attribute_data_type_enum"]
          id: string
          is_active: boolean
          is_filterable: boolean
          is_required: boolean
          options: Json | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          attribute_key: string
          attribute_name: string
          category_id: string
          data_type: Database["public"]["Enums"]["attribute_data_type_enum"]
          id?: string
          is_active?: boolean
          is_filterable?: boolean
          is_required?: boolean
          options?: Json | null
          sort_order?: number
        }
        Update: {
          attribute_key?: string
          attribute_name?: string
          category_id?: string
          data_type?: Database["public"]["Enums"]["attribute_data_type_enum"]
          id?: string
          is_active?: boolean
          is_filterable?: boolean
          is_required?: boolean
          options?: Json | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "category_attribute_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
        ]
      }
      category_bracket_mapping: {
        Row: {
          activity: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id: string
          category_id: string
          created_at: string
          id: string
          is_active: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id: string
          category_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          activity?: Database["public"]["Enums"]["posting_activity_enum"]
          bracket_id?: string
          category_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "category_bracket_mapping_bracket_id_fkey"
            columns: ["bracket_id"]
            isOneToOne: false
            referencedRelation: "commercial_pricing_bracket"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_bracket_mapping_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_bracket_mapping_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_bracket_mapping_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      category_relationship: {
        Row: {
          created_at: string
          created_by: string | null
          display_label: string
          id: string
          is_active: boolean
          relationship_type: Database["public"]["Enums"]["category_relationship_type_enum"]
          sort_order: number
          source_category_id: string
          target_category_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          display_label?: string
          id?: string
          is_active?: boolean
          relationship_type?: Database["public"]["Enums"]["category_relationship_type_enum"]
          sort_order?: number
          source_category_id: string
          target_category_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_label?: string
          id?: string
          is_active?: boolean
          relationship_type?: Database["public"]["Enums"]["category_relationship_type_enum"]
          sort_order?: number
          source_category_id?: string
          target_category_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_relationship_source_category_id_fkey"
            columns: ["source_category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_relationship_target_category_id_fkey"
            columns: ["target_category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_pricing_bracket: {
        Row: {
          created_at: string
          description: string | null
          display_name: string
          id: string
          is_active: boolean
          name: Database["public"]["Enums"]["commercial_bracket_enum"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_name: string
          id?: string
          is_active?: boolean
          name: Database["public"]["Enums"]["commercial_bracket_enum"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          display_name?: string
          id?: string
          is_active?: boolean
          name?: Database["public"]["Enums"]["commercial_bracket_enum"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commercial_pricing_bracket_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_pricing_bracket_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_event: {
        Row: {
          buyer_profile_id: string | null
          contact_method: Database["public"]["Enums"]["contact_method_enum"]
          created_at: string
          id: string
          listing_id: string
          visitor_identifier: string
          visitor_key: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_profile_id?: string | null
          contact_method: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          id?: string
          listing_id: string
          visitor_identifier: string
          visitor_key?: string | null
        }
        Update: {
          buyer_profile_id?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          id?: string
          listing_id?: string
          visitor_identifier?: string
          visitor_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_event_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_event_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_event_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_event_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      county: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      credit_package: {
        Row: {
          bracket_id: string
          created_at: string
          credits: number
          currency: string
          display_name: string
          id: string
          is_active: boolean
          price: number
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bracket_id: string
          created_at?: string
          credits: number
          currency?: string
          display_name: string
          id?: string
          is_active?: boolean
          price: number
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bracket_id?: string
          created_at?: string
          credits?: number
          currency?: string
          display_name?: string
          id?: string
          is_active?: boolean
          price?: number
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_package_bracket_id_fkey"
            columns: ["bracket_id"]
            isOneToOne: false
            referencedRelation: "commercial_pricing_bracket"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_package_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_package_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_transaction: {
        Row: {
          amount: number
          created_at: string
          credit_id: string
          id: string
          listing_id: string | null
          transaction_type: Database["public"]["Enums"]["credit_transaction_type_enum"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credit_id: string
          id?: string
          listing_id?: string | null
          transaction_type: Database["public"]["Enums"]["credit_transaction_type_enum"]
        }
        Update: {
          amount?: number
          created_at?: string
          credit_id?: string
          id?: string
          listing_id?: string | null
          transaction_type?: Database["public"]["Enums"]["credit_transaction_type_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "credit_transaction_credit_id_fkey"
            columns: ["credit_id"]
            isOneToOne: false
            referencedRelation: "listing_credit"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transaction_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transaction_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_media: {
        Row: {
          created_at: string
          display_order: number
          duration_seconds: number | null
          entity_id: string
          entity_type: string
          height: number | null
          id: string
          is_primary: boolean
          media_type: string
          mime_type: string
          original_filename: string
          provider_public_id: string
          public_url: string
          size_bytes: number
          storage_path: string
          storage_provider: string
          thumbnail_url: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          duration_seconds?: number | null
          entity_id: string
          entity_type: string
          height?: number | null
          id?: string
          is_primary?: boolean
          media_type: string
          mime_type: string
          original_filename: string
          provider_public_id: string
          public_url: string
          size_bytes: number
          storage_path: string
          storage_provider: string
          thumbnail_url?: string | null
          width?: number | null
        }
        Update: {
          created_at?: string
          display_order?: number
          duration_seconds?: number | null
          entity_id?: string
          entity_type?: string
          height?: number | null
          id?: string
          is_primary?: boolean
          media_type?: string
          mime_type?: string
          original_filename?: string
          provider_public_id?: string
          public_url?: string
          size_bytes?: number
          storage_path?: string
          storage_provider?: string
          thumbnail_url?: string | null
          width?: number | null
        }
        Relationships: []
      }
      favorite: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_comment: {
        Row: {
          id: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id: string | null
          service_offering_id: string | null
          institutional_offering_id: string | null
          author_profile_id: string
          parent_comment_id: string | null
          body: string
          body_hash: string
          path: string
          depth: number
          status: Database["public"]["Enums"]["comment_status_enum"]
          edited_at: string | null
          deleted_at: string | null
          like_count: number
          dislike_count: number
          reply_count: number
          created_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          author_profile_id: string
          parent_comment_id?: string | null
          body: string
          body_hash: string
          path: string
          depth?: number
          status?: Database["public"]["Enums"]["comment_status_enum"]
          edited_at?: string | null
          deleted_at?: string | null
          like_count?: number
          dislike_count?: number
          reply_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          target_category?: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          author_profile_id?: string
          parent_comment_id?: string | null
          body?: string
          body_hash?: string
          path?: string
          depth?: number
          status?: Database["public"]["Enums"]["comment_status_enum"]
          edited_at?: string | null
          deleted_at?: string | null
          like_count?: number
          dislike_count?: number
          reply_count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "listing_comment_listing_id_fkey", columns: ["listing_id"], isOneToOne: false, referencedRelation: "listing", referencedColumns: ["id"] },
          { foreignKeyName: "listing_comment_service_offering_id_fkey", columns: ["service_offering_id"], isOneToOne: false, referencedRelation: "service_offering", referencedColumns: ["id"] },
          { foreignKeyName: "listing_comment_institutional_offering_id_fkey", columns: ["institutional_offering_id"], isOneToOne: false, referencedRelation: "institutional_offering", referencedColumns: ["id"] },
          { foreignKeyName: "listing_comment_author_profile_id_fkey", columns: ["author_profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
          { foreignKeyName: "listing_comment_parent_comment_id_fkey", columns: ["parent_comment_id"], isOneToOne: false, referencedRelation: "listing_comment", referencedColumns: ["id"] },
        ]
      }
      listing_reaction: {
        Row: {
          id: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id: string | null
          service_offering_id: string | null
          institutional_offering_id: string | null
          profile_id: string
          reaction: Database["public"]["Enums"]["reaction_type_enum"]
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          profile_id: string
          reaction: Database["public"]["Enums"]["reaction_type_enum"]
          created_at?: string
        }
        Update: {
          id?: string
          target_category?: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          profile_id?: string
          reaction?: Database["public"]["Enums"]["reaction_type_enum"]
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "listing_reaction_listing_id_fkey", columns: ["listing_id"], isOneToOne: false, referencedRelation: "listing", referencedColumns: ["id"] },
          { foreignKeyName: "listing_reaction_service_offering_id_fkey", columns: ["service_offering_id"], isOneToOne: false, referencedRelation: "service_offering", referencedColumns: ["id"] },
          { foreignKeyName: "listing_reaction_institutional_offering_id_fkey", columns: ["institutional_offering_id"], isOneToOne: false, referencedRelation: "institutional_offering", referencedColumns: ["id"] },
          { foreignKeyName: "listing_reaction_profile_id_fkey", columns: ["profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
        ]
      }
      comment_reaction: {
        Row: {
          id: string
          comment_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["reaction_type_enum"]
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          comment_id: string
          profile_id: string
          reaction: Database["public"]["Enums"]["reaction_type_enum"]
          created_at?: string
        }
        Update: {
          id?: string
          comment_id?: string
          profile_id?: string
          reaction?: Database["public"]["Enums"]["reaction_type_enum"]
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "comment_reaction_comment_id_fkey", columns: ["comment_id"], isOneToOne: false, referencedRelation: "listing_comment", referencedColumns: ["id"] },
          { foreignKeyName: "comment_reaction_profile_id_fkey", columns: ["profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
        ]
      }
      comment_report: {
        Row: {
          id: string
          comment_id: string
          reporter_profile_id: string
          reason: Database["public"]["Enums"]["comment_report_reason_enum"]
          description: string | null
          status: Database["public"]["Enums"]["report_status_enum"]
          assigned_to: string | null
          resolution_note: string | null
          created_at: string
          updated_at: string
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          comment_id: string
          reporter_profile_id: string
          reason: Database["public"]["Enums"]["comment_report_reason_enum"]
          description?: string | null
          status?: Database["public"]["Enums"]["report_status_enum"]
          assigned_to?: string | null
          resolution_note?: string | null
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
        Update: {
          id?: string
          comment_id?: string
          reporter_profile_id?: string
          reason?: Database["public"]["Enums"]["comment_report_reason_enum"]
          description?: string | null
          status?: Database["public"]["Enums"]["report_status_enum"]
          assigned_to?: string | null
          resolution_note?: string | null
          created_at?: string
          updated_at?: string
          resolved_at?: string | null
        }
        Relationships: [
          { foreignKeyName: "comment_report_comment_id_fkey", columns: ["comment_id"], isOneToOne: false, referencedRelation: "listing_comment", referencedColumns: ["id"] },
          { foreignKeyName: "comment_report_reporter_profile_id_fkey", columns: ["reporter_profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
        ]
      }
      comment_moderation_action: {
        Row: {
          id: string
          comment_id: string
          moderator_clerk_user_id: string
          action: Database["public"]["Enums"]["comment_moderation_action_enum"]
          reason: string
          before_status: Database["public"]["Enums"]["comment_status_enum"]
          after_status: Database["public"]["Enums"]["comment_status_enum"]
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          comment_id: string
          moderator_clerk_user_id: string
          action: Database["public"]["Enums"]["comment_moderation_action_enum"]
          reason: string
          before_status: Database["public"]["Enums"]["comment_status_enum"]
          after_status: Database["public"]["Enums"]["comment_status_enum"]
          created_at?: string
        }
        Update: {
          id?: string
          comment_id?: string
          moderator_clerk_user_id?: string
          action?: Database["public"]["Enums"]["comment_moderation_action_enum"]
          reason?: string
          before_status?: Database["public"]["Enums"]["comment_status_enum"]
          after_status?: Database["public"]["Enums"]["comment_status_enum"]
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "comment_moderation_action_comment_id_fkey", columns: ["comment_id"], isOneToOne: false, referencedRelation: "listing_comment", referencedColumns: ["id"] },
        ]
      }
      share_event: {
        Row: {
          id: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id: string | null
          service_offering_id: string | null
          institutional_offering_id: string | null
          actor_profile_id: string | null
          visitor_identifier: string | null
          method: Database["public"]["Enums"]["share_method_enum"]
          status: Database["public"]["Enums"]["share_status_enum"]
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          actor_profile_id?: string | null
          visitor_identifier?: string | null
          method: Database["public"]["Enums"]["share_method_enum"]
          status?: Database["public"]["Enums"]["share_status_enum"]
          created_at?: string
        }
        Update: {
          id?: string
          target_category?: Database["public"]["Enums"]["target_category_enum"]
          listing_id?: string | null
          service_offering_id?: string | null
          institutional_offering_id?: string | null
          actor_profile_id?: string | null
          visitor_identifier?: string | null
          method?: Database["public"]["Enums"]["share_method_enum"]
          status?: Database["public"]["Enums"]["share_status_enum"]
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "share_event_listing_id_fkey", columns: ["listing_id"], isOneToOne: false, referencedRelation: "listing", referencedColumns: ["id"] },
          { foreignKeyName: "share_event_service_offering_id_fkey", columns: ["service_offering_id"], isOneToOne: false, referencedRelation: "service_offering", referencedColumns: ["id"] },
          { foreignKeyName: "share_event_institutional_offering_id_fkey", columns: ["institutional_offering_id"], isOneToOne: false, referencedRelation: "institutional_offering", referencedColumns: ["id"] },
          { foreignKeyName: "share_event_actor_profile_id_fkey", columns: ["actor_profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
        ]
      }
      filtered_comment_log: {
        Row: {
          id: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          offering_id: string
          comment_text_redacted: string
          filter_category: Database["public"]["Enums"]["filter_category_enum"]
          matched_patterns: Record<string, unknown>
          actor_profile_id: string | null
          visitor_identifier: string | null
          parent_comment_id: string | null
          created_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          target_category: Database["public"]["Enums"]["target_category_enum"]
          offering_id: string
          comment_text_redacted: string
          filter_category: Database["public"]["Enums"]["filter_category_enum"]
          matched_patterns?: Record<string, unknown>
          actor_profile_id?: string | null
          visitor_identifier?: string | null
          parent_comment_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          target_category?: Database["public"]["Enums"]["target_category_enum"]
          offering_id?: string
          comment_text_redacted?: string
          filter_category?: Database["public"]["Enums"]["filter_category_enum"]
          matched_patterns?: Record<string, unknown>
          actor_profile_id?: string | null
          visitor_identifier?: string | null
          parent_comment_id?: string | null
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "filtered_comment_log_actor_profile_id_fkey", columns: ["actor_profile_id"], isOneToOne: false, referencedRelation: "profile", referencedColumns: ["id"] },
        ]
      }
      geographical_entity: {
        Row: {
          aliases: string[]
          created_at: string
          entity_type: Database["public"]["Enums"]["geo_entity_type_enum"]
          geo_point: unknown
          id: string
          is_verified: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          created_at?: string
          entity_type: Database["public"]["Enums"]["geo_entity_type_enum"]
          geo_point?: unknown
          id?: string
          is_verified?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          aliases?: string[]
          created_at?: string
          entity_type?: Database["public"]["Enums"]["geo_entity_type_enum"]
          geo_point?: unknown
          id?: string
          is_verified?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "geographical_entity_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "geographical_entity"
            referencedColumns: ["id"]
          },
        ]
      }
      institutional_enquiry: {
        Row: {
          closed_at: string | null
          contact_method: Database["public"]["Enums"]["contact_method_enum"]
          created_at: string
          enquirer_profile_id: string
          id: string
          institutional_offering_id: string
          message: string
          provider_response: string | null
          referred_at: string | null
          responded_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          enquirer_profile_id: string
          id?: string
          institutional_offering_id: string
          message: string
          provider_response?: string | null
          referred_at?: string | null
          responded_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          enquirer_profile_id?: string
          id?: string
          institutional_offering_id?: string
          message?: string
          provider_response?: string | null
          referred_at?: string | null
          responded_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "institutional_enquiry_enquirer_profile_id_fkey"
            columns: ["enquirer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_enquiry_enquirer_profile_id_fkey"
            columns: ["enquirer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_enquiry_institutional_offering_id_fkey"
            columns: ["institutional_offering_id"]
            isOneToOne: false
            referencedRelation: "institutional_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      institutional_offering: {
        Row: {
          application_method: Database["public"]["Enums"]["application_method_enum"]
          application_requirements: NonNullable<Json>
          attributes: NonNullable<Json>
          category_id: string
          contact_email: string | null
          contact_instructions: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          description: string | null
          eligibility_criteria: NonNullable<Json>
          enquiry_method:
            | Database["public"]["Enums"]["contact_method_enum"]
            | null
          expires_at: string | null
          external_application_url: string | null
          fees: Json | null
          geographic_availability: NonNullable<Json>
          id: string
          insurance_coverage: Json | null
          intended_beneficiaries: string[]
          interest_rate_max: number | null
          interest_rate_min: number | null
          is_featured: boolean
          loan_amount_max: number | null
          loan_amount_min: number | null
          location_id: string | null
          moderation_status: Database["public"]["Enums"]["moderation_status_enum"]
          offering_type: Database["public"]["Enums"]["institutional_offering_type_enum"]
          organisation_id: string
          published_at: string | null
          reference: string
          repayment_info: string | null
          repayment_term_max_months: number | null
          repayment_term_min_months: number | null
          search_vector: unknown
          slug: string
          status: Database["public"]["Enums"]["offering_status_enum"]
          terms_and_conditions: string | null
          title: string
          updated_at: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          application_method?: Database["public"]["Enums"]["application_method_enum"]
          application_requirements?: NonNullable<Json>
          attributes?: NonNullable<Json>
          category_id: string
          contact_email?: string | null
          contact_instructions?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          eligibility_criteria?: NonNullable<Json>
          enquiry_method?:
            | Database["public"]["Enums"]["contact_method_enum"]
            | null
          expires_at?: string | null
          external_application_url?: string | null
          fees?: Json | null
          geographic_availability?: NonNullable<Json>
          id?: string
          insurance_coverage?: Json | null
          intended_beneficiaries?: string[]
          interest_rate_max?: number | null
          interest_rate_min?: number | null
          is_featured?: boolean
          loan_amount_max?: number | null
          loan_amount_min?: number | null
          location_id?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status_enum"]
          offering_type: Database["public"]["Enums"]["institutional_offering_type_enum"]
          organisation_id: string
          published_at?: string | null
          reference: string
          repayment_info?: string | null
          repayment_term_max_months?: number | null
          repayment_term_min_months?: number | null
          search_vector?: never
          slug: string
          status?: Database["public"]["Enums"]["offering_status_enum"]
          terms_and_conditions?: string | null
          title: string
          updated_at?: string
          views_count?: number
        }
        Update: {
          application_method?: Database["public"]["Enums"]["application_method_enum"]
          application_requirements?: NonNullable<Json>
          attributes?: NonNullable<Json>
          category_id?: string
          contact_email?: string | null
          contact_instructions?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          eligibility_criteria?: NonNullable<Json>
          enquiry_method?:
            | Database["public"]["Enums"]["contact_method_enum"]
            | null
          expires_at?: string | null
          external_application_url?: string | null
          fees?: Json | null
          geographic_availability?: NonNullable<Json>
          id?: string
          insurance_coverage?: Json | null
          intended_beneficiaries?: string[]
          interest_rate_max?: number | null
          interest_rate_min?: number | null
          is_featured?: boolean
          loan_amount_max?: number | null
          loan_amount_min?: number | null
          location_id?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status_enum"]
          offering_type?: Database["public"]["Enums"]["institutional_offering_type_enum"]
          organisation_id?: string
          published_at?: string | null
          reference?: string
          repayment_info?: string | null
          repayment_term_max_months?: number | null
          repayment_term_min_months?: number | null
          search_vector?: never
          slug?: string
          status?: Database["public"]["Enums"]["offering_status_enum"]
          terms_and_conditions?: string | null
          title?: string
          updated_at?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "institutional_offering_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_offering_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_offering_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_offering_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institutional_offering_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
        ]
      }
      institutional_offering_image: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          institutional_offering_id: string
          is_primary: boolean
          storage_path: string
          thumbnail_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          institutional_offering_id: string
          is_primary?: boolean
          storage_path: string
          thumbnail_url?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          institutional_offering_id?: string
          is_primary?: boolean
          storage_path?: string
          thumbnail_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "institutional_offering_image_institutional_offering_id_fkey"
            columns: ["institutional_offering_id"]
            isOneToOne: false
            referencedRelation: "institutional_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      institutional_offering_status_history: {
        Row: {
          changed_by: string
          created_at: string
          from_status:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id: string
          institutional_offering_id: string
          reason: string | null
          to_status: Database["public"]["Enums"]["offering_status_enum"]
        }
        ComputedFields: never
        Insert: {
          changed_by: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id?: string
          institutional_offering_id: string
          reason?: string | null
          to_status: Database["public"]["Enums"]["offering_status_enum"]
        }
        Update: {
          changed_by?: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id?: string
          institutional_offering_id?: string
          reason?: string | null
          to_status?: Database["public"]["Enums"]["offering_status_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "institutional_offering_status_hi_institutional_offering_id_fkey"
            columns: ["institutional_offering_id"]
            isOneToOne: false
            referencedRelation: "institutional_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_audit_result: {
        Row: {
          audit_run_id: string
          failure_point: string | null
          failure_reason: string | null
          id: string
          pass_status: Database["public"]["Enums"]["audit_pass_status_enum"]
          persona: Database["public"]["Enums"]["audit_persona_enum"]
          verified_at: string
          workflow_name: string
          workflow_steps: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          audit_run_id: string
          failure_point?: string | null
          failure_reason?: string | null
          id?: string
          pass_status: Database["public"]["Enums"]["audit_pass_status_enum"]
          persona: Database["public"]["Enums"]["audit_persona_enum"]
          verified_at?: string
          workflow_name: string
          workflow_steps?: NonNullable<Json>
        }
        Update: {
          audit_run_id?: string
          failure_point?: string | null
          failure_reason?: string | null
          id?: string
          pass_status?: Database["public"]["Enums"]["audit_pass_status_enum"]
          persona?: Database["public"]["Enums"]["audit_persona_enum"]
          verified_at?: string
          workflow_name?: string
          workflow_steps?: NonNullable<Json>
        }
        Relationships: []
      }
      listing: {
        Row: {
          attributes: NonNullable<Json>
          authorisation_method:
            | Database["public"]["Enums"]["authorisation_method_enum"]
            | null
          business_profile_id: string | null
          category_id: string
          commercial_bracket_id: string | null
          commercial_classification: boolean
          condition: Database["public"]["Enums"]["listing_condition_enum"]
          contact_preferences: NonNullable<Json>
          created_at: string
          currency: string
          deleted_at: string | null
          description: string | null
          entitlement_state: Database["public"]["Enums"]["entitlement_state_enum"]
          expires_at: string | null
          expiry_warning_sent: boolean
          geo_entity_id: string | null
          geo_point: unknown
          id: string
          is_featured: boolean
          last_availability_confirmed_at: string | null
          last_reclassified_at: string | null
          location_id: string | null
          material_change_hash: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family: Database["public"]["Enums"]["offering_family_enum"]
          organisation_id: string | null
          payment_state:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          posting_activity:
            | Database["public"]["Enums"]["posting_activity_enum"]
            | null
          price: number
          price_unit: string | null
          pricing_snapshot: Json | null
          publication_state:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at: string | null
          quantity_available: number | null
          quantity_unit: string | null
          reference: string
          search_vector: unknown
          seller_profile_id: string
          slug: string
          sold_at: string | null
          status: Database["public"]["Enums"]["listing_status_enum"]
          title: string
          updated_at: string
          verification_state: Database["public"]["Enums"]["verification_state_enum"]
          views_count: number
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          authorisation_method?:
            | Database["public"]["Enums"]["authorisation_method_enum"]
            | null
          business_profile_id?: string | null
          category_id: string
          commercial_bracket_id?: string | null
          commercial_classification?: boolean
          condition?: Database["public"]["Enums"]["listing_condition_enum"]
          contact_preferences?: NonNullable<Json>
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          entitlement_state?: Database["public"]["Enums"]["entitlement_state_enum"]
          expires_at?: string | null
          expiry_warning_sent?: boolean
          geo_entity_id?: string | null
          geo_point?: unknown
          id?: string
          is_featured?: boolean
          last_availability_confirmed_at?: string | null
          last_reclassified_at?: string | null
          location_id?: string | null
          material_change_hash?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family?: Database["public"]["Enums"]["offering_family_enum"]
          organisation_id?: string | null
          payment_state?:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          posting_activity?:
            | Database["public"]["Enums"]["posting_activity_enum"]
            | null
          price: number
          price_unit?: string | null
          pricing_snapshot?: Json | null
          publication_state?:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          reference: string
          search_vector?: never
          seller_profile_id: string
          slug: string
          sold_at?: string | null
          status?: Database["public"]["Enums"]["listing_status_enum"]
          title: string
          updated_at?: string
          verification_state?: Database["public"]["Enums"]["verification_state_enum"]
          views_count?: number
        }
        Update: {
          attributes?: NonNullable<Json>
          authorisation_method?:
            | Database["public"]["Enums"]["authorisation_method_enum"]
            | null
          business_profile_id?: string | null
          category_id?: string
          commercial_bracket_id?: string | null
          commercial_classification?: boolean
          condition?: Database["public"]["Enums"]["listing_condition_enum"]
          contact_preferences?: NonNullable<Json>
          created_at?: string
          currency?: string
          deleted_at?: string | null
          description?: string | null
          entitlement_state?: Database["public"]["Enums"]["entitlement_state_enum"]
          expires_at?: string | null
          expiry_warning_sent?: boolean
          geo_entity_id?: string | null
          geo_point?: unknown
          id?: string
          is_featured?: boolean
          last_availability_confirmed_at?: string | null
          last_reclassified_at?: string | null
          location_id?: string | null
          material_change_hash?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family?: Database["public"]["Enums"]["offering_family_enum"]
          organisation_id?: string | null
          payment_state?:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          posting_activity?:
            | Database["public"]["Enums"]["posting_activity_enum"]
            | null
          price?: number
          price_unit?: string | null
          pricing_snapshot?: Json | null
          publication_state?:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          reference?: string
          search_vector?: never
          seller_profile_id?: string
          slug?: string
          sold_at?: string | null
          status?: Database["public"]["Enums"]["listing_status_enum"]
          title?: string
          updated_at?: string
          verification_state?: Database["public"]["Enums"]["verification_state_enum"]
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "listing_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_commercial_bracket_id_fkey"
            columns: ["commercial_bracket_id"]
            isOneToOne: false
            referencedRelation: "commercial_pricing_bracket"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_geo_entity_id_fkey"
            columns: ["geo_entity_id"]
            isOneToOne: false
            referencedRelation: "geographical_entity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_credit: {
        Row: {
          created_at: string
          credits_purchased: number
          credits_remaining: number
          id: string
          payment_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_purchased: number
          credits_remaining?: number
          id?: string
          payment_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          credits_purchased?: number
          credits_remaining?: number
          id?: string
          payment_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_credit_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_credit_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_credit_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_image: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_primary: boolean
          listing_id: string
          storage_path: string
          thumbnail_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          listing_id: string
          storage_path: string
          thumbnail_url?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          listing_id?: string
          storage_path?: string
          thumbnail_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_image_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_image_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_status_history: {
        Row: {
          changed_by: string
          created_at: string
          from_status: Database["public"]["Enums"]["listing_status_enum"] | null
          id: string
          listing_id: string | null
          reason: string | null
          to_status: Database["public"]["Enums"]["listing_status_enum"]
        }
        ComputedFields: never
        Insert: {
          changed_by: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          id?: string
          listing_id?: string | null
          reason?: string | null
          to_status: Database["public"]["Enums"]["listing_status_enum"]
        }
        Update: {
          changed_by?: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          id?: string
          listing_id?: string | null
          reason?: string | null
          to_status?: Database["public"]["Enums"]["listing_status_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "listing_status_history_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_status_history_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_view: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          viewer_profile_id: string | null
          visitor_identifier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          viewer_profile_id?: string | null
          visitor_identifier: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          viewer_profile_id?: string | null
          visitor_identifier?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_view_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_view_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_view_viewer_profile_id_fkey"
            columns: ["viewer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_view_viewer_profile_id_fkey"
            columns: ["viewer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      nl_search_interpretation: {
        Row: {
          buyer_profile_id: string | null
          created_at: string
          fallback_used: boolean
          id: string
          interpretation_confidence: number
          interpreted_filters: NonNullable<Json>
          is_confirmed: boolean
          raw_phrase: string
        }
        ComputedFields: never
        Insert: {
          buyer_profile_id?: string | null
          created_at?: string
          fallback_used?: boolean
          id?: string
          interpretation_confidence?: number
          interpreted_filters?: NonNullable<Json>
          is_confirmed?: boolean
          raw_phrase: string
        }
        Update: {
          buyer_profile_id?: string | null
          created_at?: string
          fallback_used?: boolean
          id?: string
          interpretation_confidence?: number
          interpreted_filters?: NonNullable<Json>
          is_confirmed?: boolean
          raw_phrase?: string
        }
        Relationships: [
          {
            foreignKeyName: "nl_search_interpretation_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nl_search_interpretation_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      notification: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          notification_type: Database["public"]["Enums"]["notification_type_enum"]
          profile_id: string
          related_entity_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          notification_type: Database["public"]["Enums"]["notification_type_enum"]
          profile_id: string
          related_entity_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          notification_type?: Database["public"]["Enums"]["notification_type_enum"]
          profile_id?: string
          related_entity_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation: {
        Row: {
          business_type: string | null
          county_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          email: string | null
          geo_point: unknown
          id: string
          location_text: string | null
          logo_url: string | null
          metadata: NonNullable<Json>
          name: string
          organisation_type: Database["public"]["Enums"]["organisation_type_enum"]
          phone: string | null
          registration_number: string | null
          slug: string
          status: Database["public"]["Enums"]["organisation_status_enum"]
          updated_at: string
          verification_status: Database["public"]["Enums"]["verification_status_enum"]
          website: string | null
        }
        ComputedFields: never
        Insert: {
          business_type?: string | null
          county_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          email?: string | null
          geo_point?: unknown
          id?: string
          location_text?: string | null
          logo_url?: string | null
          metadata?: NonNullable<Json>
          name: string
          organisation_type: Database["public"]["Enums"]["organisation_type_enum"]
          phone?: string | null
          registration_number?: string | null
          slug: string
          status?: Database["public"]["Enums"]["organisation_status_enum"]
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status_enum"]
          website?: string | null
        }
        Update: {
          business_type?: string | null
          county_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          email?: string | null
          geo_point?: unknown
          id?: string
          location_text?: string | null
          logo_url?: string | null
          metadata?: NonNullable<Json>
          name?: string
          organisation_type?: Database["public"]["Enums"]["organisation_type_enum"]
          phone?: string | null
          registration_number?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["organisation_status_enum"]
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["verification_status_enum"]
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisation_county_id_fkey"
            columns: ["county_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation_invitation: {
        Row: {
          accepted_at: string | null
          accepted_by_profile_id: string | null
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invitee_email: string | null
          invitee_profile_id: string | null
          organisation_id: string
          role: Database["public"]["Enums"]["organisation_role_enum"]
          status: Database["public"]["Enums"]["invitation_status_enum"]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by_profile_id?: string | null
          created_at?: string
          expires_at: string
          id?: string
          invited_by: string
          invitee_email?: string | null
          invitee_profile_id?: string | null
          organisation_id: string
          role: Database["public"]["Enums"]["organisation_role_enum"]
          status?: Database["public"]["Enums"]["invitation_status_enum"]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by_profile_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invitee_email?: string | null
          invitee_profile_id?: string | null
          organisation_id?: string
          role?: Database["public"]["Enums"]["organisation_role_enum"]
          status?: Database["public"]["Enums"]["invitation_status_enum"]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisation_invitation_accepted_by_profile_id_fkey"
            columns: ["accepted_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_accepted_by_profile_id_fkey"
            columns: ["accepted_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_invitee_profile_id_fkey"
            columns: ["invitee_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_invitee_profile_id_fkey"
            columns: ["invitee_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_invitation_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation_member: {
        Row: {
          created_at: string
          id: string
          invited_at: string | null
          invited_by: string | null
          joined_at: string
          organisation_id: string
          profile_id: string
          removed_at: string | null
          role: Database["public"]["Enums"]["organisation_role_enum"]
          status: Database["public"]["Enums"]["member_status_enum"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          joined_at?: string
          organisation_id: string
          profile_id: string
          removed_at?: string | null
          role: Database["public"]["Enums"]["organisation_role_enum"]
          status?: Database["public"]["Enums"]["member_status_enum"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          joined_at?: string
          organisation_id?: string
          profile_id?: string
          removed_at?: string | null
          role?: Database["public"]["Enums"]["organisation_role_enum"]
          status?: Database["public"]["Enums"]["member_status_enum"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisation_member_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_member_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_member_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_member_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_member_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      payment: {
        Row: {
          amount: number
          confirmed_at: string | null
          correlation_id: string | null
          created_at: string
          currency: string
          failure_reason: string | null
          fulfilment_status: Database["public"]["Enums"]["fulfilment_status_enum"]
          id: string
          idempotency_key: string | null
          listing_id: string | null
          metadata: NonNullable<Json>
          payment_provider: Database["public"]["Enums"]["payment_provider_enum"]
          payment_purpose: Database["public"]["Enums"]["payment_purpose_enum"]
          phone: string | null
          pricing_snapshot: Json | null
          profile_id: string
          provider_checkout_id: string | null
          provider_receipt_number: string | null
          provider_request_id: string | null
          status: Database["public"]["Enums"]["payment_status_enum"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          confirmed_at?: string | null
          correlation_id?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          fulfilment_status?: Database["public"]["Enums"]["fulfilment_status_enum"]
          id?: string
          idempotency_key?: string | null
          listing_id?: string | null
          metadata?: NonNullable<Json>
          payment_provider?: Database["public"]["Enums"]["payment_provider_enum"]
          payment_purpose: Database["public"]["Enums"]["payment_purpose_enum"]
          phone?: string | null
          pricing_snapshot?: Json | null
          profile_id: string
          provider_checkout_id?: string | null
          provider_receipt_number?: string | null
          provider_request_id?: string | null
          status?: Database["public"]["Enums"]["payment_status_enum"]
          updated_at?: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          correlation_id?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          fulfilment_status?: Database["public"]["Enums"]["fulfilment_status_enum"]
          id?: string
          idempotency_key?: string | null
          listing_id?: string | null
          metadata?: NonNullable<Json>
          payment_provider?: Database["public"]["Enums"]["payment_provider_enum"]
          payment_purpose?: Database["public"]["Enums"]["payment_purpose_enum"]
          phone?: string | null
          pricing_snapshot?: Json | null
          profile_id?: string
          provider_checkout_id?: string | null
          provider_receipt_number?: string | null
          provider_request_id?: string | null
          status?: Database["public"]["Enums"]["payment_status_enum"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_media_upload: {
        Row: {
          created_at: string
          entity_id: string
          entity_type: string
          expires_at: string
          id: string
          media_type: string
          mime_type: string
          profile_id: string
          storage_path: string
          storage_provider: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_type: string
          expires_at?: string
          id?: string
          media_type: string
          mime_type?: string
          profile_id: string
          storage_path: string
          storage_provider: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_type?: string
          expires_at?: string
          id?: string
          media_type?: string
          mime_type?: string
          profile_id?: string
          storage_path?: string
          storage_provider?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_media_upload_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_media_upload_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_upload: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          listing_id: string
          profile_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          listing_id: string
          profile_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          listing_id?: string
          profile_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_upload_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_upload_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_upload_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_upload_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_config: {
        Row: {
          description: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: number
        }
        Update: {
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_rule: {
        Row: {
          action_type: Database["public"]["Enums"]["pricing_action_enum"] | null
          capability: Database["public"]["Enums"]["capability_enum"] | null
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          duration_days: number | null
          id: string
          is_active: boolean
          offering_family:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          price: number
          priority: number
          rule_key: string
          specificity: number
          subscription_package:
            | Database["public"]["Enums"]["subscription_package_enum"]
            | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          action_type?:
            | Database["public"]["Enums"]["pricing_action_enum"]
            | null
          capability?: Database["public"]["Enums"]["capability_enum"] | null
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_active?: boolean
          offering_family?:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          price: number
          priority?: number
          rule_key: string
          specificity?: number
          subscription_package?:
            | Database["public"]["Enums"]["subscription_package_enum"]
            | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          action_type?:
            | Database["public"]["Enums"]["pricing_action_enum"]
            | null
          capability?: Database["public"]["Enums"]["capability_enum"] | null
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_active?: boolean
          offering_family?:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          price?: number
          priority?: number
          rule_key?: string
          specificity?: number
          subscription_package?:
            | Database["public"]["Enums"]["subscription_package_enum"]
            | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pricing_rule_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_rule_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_rule_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profile: {
        Row: {
          account_preferences: NonNullable<Json>
          account_type: Database["public"]["Enums"]["account_type_enum"] | null
          agricultural_operating_location: string | null
          alternative_contact_number: string | null
          clerk_user_id: string
          commercial_onboarding_completed: boolean
          county_id: string | null
          created_at: string
          email: string | null
          first_listing_onboarding_at: string | null
          first_listing_onboarding_completed: boolean
          first_name: string | null
          full_name: string | null
          geo_entity_id: string | null
          id: string
          is_active: boolean
          last_name: string | null
          locality: string | null
          marketplace_participation_categories: NonNullable<Json>
          notification_preferences: NonNullable<Json>
          onboarding_completed: boolean
          organisation_id: string | null
          phone_number: string | null
          preferred_language: string | null
          profile_completed: boolean
          profile_completed_at: string | null
          profile_description: string | null
          profile_image_url: string | null
          updated_at: string
          username: string | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          account_preferences?: NonNullable<Json>
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          agricultural_operating_location?: string | null
          alternative_contact_number?: string | null
          clerk_user_id: string
          commercial_onboarding_completed?: boolean
          county_id?: string | null
          created_at?: string
          email?: string | null
          first_listing_onboarding_at?: string | null
          first_listing_onboarding_completed?: boolean
          first_name?: string | null
          full_name?: string | null
          geo_entity_id?: string | null
          id?: string
          is_active?: boolean
          last_name?: string | null
          locality?: string | null
          marketplace_participation_categories?: NonNullable<Json>
          notification_preferences?: NonNullable<Json>
          onboarding_completed?: boolean
          organisation_id?: string | null
          phone_number?: string | null
          preferred_language?: string | null
          profile_completed?: boolean
          profile_completed_at?: string | null
          profile_description?: string | null
          profile_image_url?: string | null
          updated_at?: string
          username?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          account_preferences?: NonNullable<Json>
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          agricultural_operating_location?: string | null
          alternative_contact_number?: string | null
          clerk_user_id?: string
          commercial_onboarding_completed?: boolean
          county_id?: string | null
          created_at?: string
          email?: string | null
          first_listing_onboarding_at?: string | null
          first_listing_onboarding_completed?: boolean
          first_name?: string | null
          full_name?: string | null
          geo_entity_id?: string | null
          id?: string
          is_active?: boolean
          last_name?: string | null
          locality?: string | null
          marketplace_participation_categories?: NonNullable<Json>
          notification_preferences?: NonNullable<Json>
          onboarding_completed?: boolean
          organisation_id?: string | null
          phone_number?: string | null
          preferred_language?: string | null
          profile_completed?: boolean
          profile_completed_at?: string | null
          profile_description?: string | null
          profile_image_url?: string | null
          updated_at?: string
          username?: string | null
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_county_id_fkey"
            columns: ["county_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_geo_entity_id_fkey"
            columns: ["geo_entity_id"]
            isOneToOne: false
            referencedRelation: "geographical_entity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_activity: {
        Row: {
          activity: Database["public"]["Enums"]["activity_label_enum"]
          created_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          activity: Database["public"]["Enums"]["activity_label_enum"]
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          activity?: Database["public"]["Enums"]["activity_label_enum"]
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_activity_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_activity_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit: {
        Row: {
          count: number
          created_at: string
          endpoint: string
          id: string
          identifier: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          created_at?: string
          endpoint: string
          id?: string
          identifier: string
          window_start?: string
        }
        Update: {
          count?: number
          created_at?: string
          endpoint?: string
          id?: string
          identifier?: string
          window_start?: string
        }
        Relationships: []
      }
      recommendation: {
        Row: {
          buyer_profile_id: string
          created_at: string
          explanation: string | null
          id: string
          is_dismissed: boolean
          listing_id: string
          relevance_score: number
          source: Database["public"]["Enums"]["recommendation_source_enum"]
        }
        ComputedFields: never
        Insert: {
          buyer_profile_id: string
          created_at?: string
          explanation?: string | null
          id?: string
          is_dismissed?: boolean
          listing_id: string
          relevance_score: number
          source: Database["public"]["Enums"]["recommendation_source_enum"]
        }
        Update: {
          buyer_profile_id?: string
          created_at?: string
          explanation?: string | null
          id?: string
          is_dismissed?: boolean
          listing_id?: string
          relevance_score?: number
          source?: Database["public"]["Enums"]["recommendation_source_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_feedback: {
        Row: {
          buyer_profile_id: string
          created_at: string
          feedback_type: Database["public"]["Enums"]["recommendation_feedback_type_enum"]
          id: string
          listing_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_profile_id: string
          created_at?: string
          feedback_type: Database["public"]["Enums"]["recommendation_feedback_type_enum"]
          id?: string
          listing_id: string
        }
        Update: {
          buyer_profile_id?: string
          created_at?: string
          feedback_type?: Database["public"]["Enums"]["recommendation_feedback_type_enum"]
          id?: string
          listing_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_feedback_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_feedback_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_feedback_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendation_feedback_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_weight: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          updated_by: string | null
          weight_key: Database["public"]["Enums"]["recommendation_weight_key_enum"]
          weight_value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          weight_key: Database["public"]["Enums"]["recommendation_weight_key_enum"]
          weight_value: number
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          updated_by?: string | null
          weight_key?: Database["public"]["Enums"]["recommendation_weight_key_enum"]
          weight_value?: number
        }
        Relationships: []
      }
      report: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string
          id: string
          listing_id: string
          reason: Database["public"]["Enums"]["report_reason_enum"]
          reporter_profile_id: string
          resolution_note: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["report_status_enum"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description: string
          id?: string
          listing_id: string
          reason: Database["public"]["Enums"]["report_reason_enum"]
          reporter_profile_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status_enum"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string
          id?: string
          listing_id?: string
          reason?: Database["public"]["Enums"]["report_reason_enum"]
          reporter_profile_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["report_status_enum"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_reporter_profile_id_fkey"
            columns: ["reporter_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_reporter_profile_id_fkey"
            columns: ["reporter_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_search: {
        Row: {
          alert_frequency: Database["public"]["Enums"]["alert_frequency_enum"]
          buyer_profile_id: string
          created_at: string
          criteria_hash: string
          id: string
          is_paused: boolean
          name: string
          preferences: NonNullable<Json>
          search_criteria: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alert_frequency?: Database["public"]["Enums"]["alert_frequency_enum"]
          buyer_profile_id: string
          created_at?: string
          criteria_hash: string
          id?: string
          is_paused?: boolean
          name: string
          preferences?: NonNullable<Json>
          search_criteria?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          alert_frequency?: Database["public"]["Enums"]["alert_frequency_enum"]
          buyer_profile_id?: string
          created_at?: string
          criteria_hash?: string
          id?: string
          is_paused?: boolean
          name?: string
          preferences?: NonNullable<Json>
          search_criteria?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_search_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_search_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_search_match: {
        Row: {
          created_at: string
          explanation: string | null
          id: string
          listing_id: string
          notification_sent: boolean
          notified_at: string | null
          relevance_score: number | null
          saved_search_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          explanation?: string | null
          id?: string
          listing_id: string
          notification_sent?: boolean
          notified_at?: string | null
          relevance_score?: number | null
          saved_search_id: string
        }
        Update: {
          created_at?: string
          explanation?: string | null
          id?: string
          listing_id?: string
          notification_sent?: boolean
          notified_at?: string | null
          relevance_score?: number | null
          saved_search_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_search_match_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_search_match_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_search_match_saved_search_id_fkey"
            columns: ["saved_search_id"]
            isOneToOne: false
            referencedRelation: "saved_search"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_search_match_queue: {
        Row: {
          enqueued_at: string
          id: string
          listing_id: string
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          enqueued_at?: string
          id?: string
          listing_id: string
          processed_at?: string | null
        }
        Update: {
          enqueued_at?: string
          id?: string
          listing_id?: string
          processed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_search_match_queue_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_search_match_queue_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listing_with_derived_status"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_seller: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          seller_profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          seller_profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          seller_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_seller_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_seller_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_seller_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_seller_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      service_enquiry: {
        Row: {
          closed_at: string | null
          contact_method: Database["public"]["Enums"]["contact_method_enum"]
          created_at: string
          enquirer_profile_id: string
          id: string
          message: string
          provider_response: string | null
          responded_at: string | null
          service_offering_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          enquirer_profile_id: string
          id?: string
          message: string
          provider_response?: string | null
          responded_at?: string | null
          service_offering_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          contact_method?: Database["public"]["Enums"]["contact_method_enum"]
          created_at?: string
          enquirer_profile_id?: string
          id?: string
          message?: string
          provider_response?: string | null
          responded_at?: string | null
          service_offering_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_enquiry_enquirer_profile_id_fkey"
            columns: ["enquirer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_enquiry_enquirer_profile_id_fkey"
            columns: ["enquirer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_enquiry_service_offering_id_fkey"
            columns: ["service_offering_id"]
            isOneToOne: false
            referencedRelation: "service_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      service_offering: {
        Row: {
          attributes: NonNullable<Json>
          availability: NonNullable<Json>
          category_id: string
          contact_preferences: NonNullable<Json>
          coverage_areas: NonNullable<Json>
          created_at: string
          description: string | null
          expires_at: string | null
          geo_point: unknown
          id: string
          is_featured: boolean
          location_id: string | null
          moderation_status: Database["public"]["Enums"]["moderation_status_enum"]
          organisation_id: string | null
          price: number | null
          price_unit: string | null
          pricing_model: Database["public"]["Enums"]["service_pricing_model_enum"]
          provider_profile_id: string | null
          published_at: string | null
          reference: string
          search_vector: unknown
          slug: string
          status: Database["public"]["Enums"]["offering_status_enum"]
          title: string
          updated_at: string
          views_count: number
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          availability?: NonNullable<Json>
          category_id: string
          contact_preferences?: NonNullable<Json>
          coverage_areas?: NonNullable<Json>
          created_at?: string
          description?: string | null
          expires_at?: string | null
          geo_point?: unknown
          id?: string
          is_featured?: boolean
          location_id?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status_enum"]
          organisation_id?: string | null
          price?: number | null
          price_unit?: string | null
          pricing_model: Database["public"]["Enums"]["service_pricing_model_enum"]
          provider_profile_id?: string | null
          published_at?: string | null
          reference: string
          search_vector?: never
          slug: string
          status?: Database["public"]["Enums"]["offering_status_enum"]
          title: string
          updated_at?: string
          views_count?: number
        }
        Update: {
          attributes?: NonNullable<Json>
          availability?: NonNullable<Json>
          category_id?: string
          contact_preferences?: NonNullable<Json>
          coverage_areas?: NonNullable<Json>
          created_at?: string
          description?: string | null
          expires_at?: string | null
          geo_point?: unknown
          id?: string
          is_featured?: boolean
          location_id?: string | null
          moderation_status?: Database["public"]["Enums"]["moderation_status_enum"]
          organisation_id?: string | null
          price?: number | null
          price_unit?: string | null
          pricing_model?: Database["public"]["Enums"]["service_pricing_model_enum"]
          provider_profile_id?: string | null
          published_at?: string | null
          reference?: string
          search_vector?: never
          slug?: string
          status?: Database["public"]["Enums"]["offering_status_enum"]
          title?: string
          updated_at?: string
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_offering_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_offering_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_offering_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_offering_provider_profile_id_fkey"
            columns: ["provider_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_offering_provider_profile_id_fkey"
            columns: ["provider_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      service_offering_image: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_primary: boolean
          service_offering_id: string
          storage_path: string
          thumbnail_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          service_offering_id: string
          storage_path: string
          thumbnail_url?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          service_offering_id?: string
          storage_path?: string
          thumbnail_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_offering_image_service_offering_id_fkey"
            columns: ["service_offering_id"]
            isOneToOne: false
            referencedRelation: "service_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      service_offering_status_history: {
        Row: {
          changed_by: string
          created_at: string
          from_status:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id: string
          reason: string | null
          service_offering_id: string
          to_status: Database["public"]["Enums"]["offering_status_enum"]
        }
        ComputedFields: never
        Insert: {
          changed_by: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id?: string
          reason?: string | null
          service_offering_id: string
          to_status: Database["public"]["Enums"]["offering_status_enum"]
        }
        Update: {
          changed_by?: string
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["offering_status_enum"]
            | null
          id?: string
          reason?: string | null
          service_offering_id?: string
          to_status?: Database["public"]["Enums"]["offering_status_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "service_offering_status_history_service_offering_id_fkey"
            columns: ["service_offering_id"]
            isOneToOne: false
            referencedRelation: "service_offering"
            referencedColumns: ["id"]
          },
        ]
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        ComputedFields: never
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      storage_orphan_queue: {
        Row: {
          attempts: number
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          last_attempt_at: string | null
          last_error: string | null
          max_attempts: number
          provider: string
          resolved_at: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          max_attempts?: number
          provider?: string
          resolved_at?: string | null
          storage_path: string
        }
        Update: {
          attempts?: number
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          max_attempts?: number
          provider?: string
          resolved_at?: string | null
          storage_path?: string
        }
        Relationships: []
      }
      subscription: {
        Row: {
          cancelled_at: string | null
          created_at: string
          expires_at: string
          features: NonNullable<Json>
          id: string
          included_listings: number
          organisation_id: string | null
          package: Database["public"]["Enums"]["subscription_package_enum"]
          payment_id: string
          payment_reference: string
          profile_id: string | null
          remaining_listings: number
          starts_at: string
          status: Database["public"]["Enums"]["subscription_status_enum"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          created_at?: string
          expires_at: string
          features?: NonNullable<Json>
          id?: string
          included_listings?: number
          organisation_id?: string | null
          package: Database["public"]["Enums"]["subscription_package_enum"]
          payment_id: string
          payment_reference: string
          profile_id?: string | null
          remaining_listings?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["subscription_status_enum"]
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          created_at?: string
          expires_at?: string
          features?: NonNullable<Json>
          id?: string
          included_listings?: number
          organisation_id?: string | null
          package?: Database["public"]["Enums"]["subscription_package_enum"]
          payment_id?: string
          payment_reference?: string
          profile_id?: string | null
          remaining_listings?: number
          starts_at?: string
          status?: Database["public"]["Enums"]["subscription_status_enum"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string
          id: string
          requester_profile_id: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["support_ticket_status_enum"]
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description: string
          id?: string
          requester_profile_id: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["support_ticket_status_enum"]
          subject: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string
          id?: string
          requester_profile_id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["support_ticket_status_enum"]
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_requester_profile_id_fkey"
            columns: ["requester_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_requester_profile_id_fkey"
            columns: ["requester_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      ui_backend_alignment: {
        Row: {
          alignment_status: Database["public"]["Enums"]["ui_alignment_status_enum"]
          audit_run_id: string
          backend_operation: string | null
          control_identifier: string
          control_type: Database["public"]["Enums"]["ui_control_type_enum"]
          created_at: string
          evidence: string
          id: string
          remediation_action: string | null
        }
        ComputedFields: never
        Insert: {
          alignment_status: Database["public"]["Enums"]["ui_alignment_status_enum"]
          audit_run_id?: string
          backend_operation?: string | null
          control_identifier: string
          control_type: Database["public"]["Enums"]["ui_control_type_enum"]
          created_at?: string
          evidence: string
          id?: string
          remediation_action?: string | null
        }
        Update: {
          alignment_status?: Database["public"]["Enums"]["ui_alignment_status_enum"]
          audit_run_id?: string
          backend_operation?: string | null
          control_identifier?: string
          control_type?: Database["public"]["Enums"]["ui_control_type_enum"]
          created_at?: string
          evidence?: string
          id?: string
          remediation_action?: string | null
        }
        Relationships: []
      }
      user_capability: {
        Row: {
          capability: Database["public"]["Enums"]["capability_enum"]
          created_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          capability: Database["public"]["Enums"]["capability_enum"]
          created_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          capability?: Database["public"]["Enums"]["capability_enum"]
          created_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_capability_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_capability_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_review: {
        Row: {
          corrections_note: string | null
          created_at: string
          decision: Database["public"]["Enums"]["verification_review_decision_enum"]
          id: string
          new_status:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          notes: string | null
          previous_status:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          reviewer_profile_id: string | null
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          corrections_note?: string | null
          created_at?: string
          decision: Database["public"]["Enums"]["verification_review_decision_enum"]
          id?: string
          new_status?:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          notes?: string | null
          previous_status?:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          reviewer_profile_id?: string | null
          submission_id: string
        }
        Update: {
          corrections_note?: string | null
          created_at?: string
          decision?: Database["public"]["Enums"]["verification_review_decision_enum"]
          id?: string
          new_status?:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          notes?: string | null
          previous_status?:
            | Database["public"]["Enums"]["verification_submission_status_enum"]
            | null
          reviewer_profile_id?: string | null
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_review_reviewer_profile_id_fkey"
            columns: ["reviewer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_review_reviewer_profile_id_fkey"
            columns: ["reviewer_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_review_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "verification_submission"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_submission: {
        Row: {
          category_id: string | null
          corrections_note: string | null
          created_at: string
          evidence: NonNullable<Json>
          evidence_documents: string[]
          id: string
          organisation_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verification_submission_status_enum"]
          submitted_at: string | null
          submitted_by_profile_id: string
          updated_at: string
          verification_type: Database["public"]["Enums"]["verification_type_enum"]
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          corrections_note?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          evidence_documents?: string[]
          id?: string
          organisation_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_submission_status_enum"]
          submitted_at?: string | null
          submitted_by_profile_id: string
          updated_at?: string
          verification_type: Database["public"]["Enums"]["verification_type_enum"]
        }
        Update: {
          category_id?: string | null
          corrections_note?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          evidence_documents?: string[]
          id?: string
          organisation_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_submission_status_enum"]
          submitted_at?: string | null
          submitted_by_profile_id?: string
          updated_at?: string
          verification_type?: Database["public"]["Enums"]["verification_type_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "verification_submission_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_submission_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_submission_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_submission_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_submission_submitted_by_profile_id_fkey"
            columns: ["submitted_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_submission_submitted_by_profile_id_fkey"
            columns: ["submitted_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      business_profile_public: {
        Row: {
          business_description: string | null
          business_location: string | null
          business_logo_url: string | null
          business_name: string | null
          business_type: string | null
          created_at: string | null
          id: string | null
          profile_id: string | null
          verification_status:
            | Database["public"]["Enums"]["verification_status_enum"]
            | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "business_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_profile_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      listing_with_derived_status: {
        Row: {
          attributes: Json | null
          business_profile_id: string | null
          category_id: string | null
          commercial_bracket_id: string | null
          commercial_classification: boolean | null
          condition:
            | Database["public"]["Enums"]["listing_condition_enum"]
            | null
          contact_preferences: Json | null
          created_at: string | null
          currency: string | null
          derived_status:
            | Database["public"]["Enums"]["listing_status_enum"]
            | null
          description: string | null
          entitlement_state:
            | Database["public"]["Enums"]["entitlement_state_enum"]
            | null
          expires_at: string | null
          expiry_warning_sent: boolean | null
          geo_entity_id: string | null
          geo_point: unknown
          id: string | null
          is_featured: boolean | null
          last_availability_confirmed_at: string | null
          last_reclassified_at: string | null
          location_id: string | null
          material_change_hash: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          organisation_id: string | null
          payment_state:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          price: number | null
          price_unit: string | null
          pricing_snapshot: Json | null
          publication_state:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at: string | null
          quantity_available: number | null
          quantity_unit: string | null
          reference: string | null
          search_vector: unknown
          seller_profile_id: string | null
          slug: string | null
          sold_at: string | null
          status: Database["public"]["Enums"]["listing_status_enum"] | null
          title: string | null
          updated_at: string | null
          verification_state:
            | Database["public"]["Enums"]["verification_state_enum"]
            | null
          views_count: number | null
        }
        ComputedFields: never
        Insert: {
          attributes?: Json | null
          business_profile_id?: string | null
          category_id?: string | null
          commercial_bracket_id?: string | null
          commercial_classification?: boolean | null
          condition?:
            | Database["public"]["Enums"]["listing_condition_enum"]
            | null
          contact_preferences?: Json | null
          created_at?: string | null
          currency?: string | null
          derived_status?: never
          description?: string | null
          entitlement_state?:
            | Database["public"]["Enums"]["entitlement_state_enum"]
            | null
          expires_at?: string | null
          expiry_warning_sent?: boolean | null
          geo_entity_id?: string | null
          geo_point?: unknown
          id?: string | null
          is_featured?: boolean | null
          last_availability_confirmed_at?: string | null
          last_reclassified_at?: string | null
          location_id?: string | null
          material_change_hash?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family?:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          organisation_id?: string | null
          payment_state?:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          price?: number | null
          price_unit?: string | null
          pricing_snapshot?: Json | null
          publication_state?:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          reference?: string | null
          search_vector?: unknown
          seller_profile_id?: string | null
          slug?: string | null
          sold_at?: string | null
          status?: Database["public"]["Enums"]["listing_status_enum"] | null
          title?: string | null
          updated_at?: string | null
          verification_state?:
            | Database["public"]["Enums"]["verification_state_enum"]
            | null
          views_count?: number | null
        }
        Update: {
          attributes?: Json | null
          business_profile_id?: string | null
          category_id?: string | null
          commercial_bracket_id?: string | null
          commercial_classification?: boolean | null
          condition?:
            | Database["public"]["Enums"]["listing_condition_enum"]
            | null
          contact_preferences?: Json | null
          created_at?: string | null
          currency?: string | null
          derived_status?: never
          description?: string | null
          entitlement_state?:
            | Database["public"]["Enums"]["entitlement_state_enum"]
            | null
          expires_at?: string | null
          expiry_warning_sent?: boolean | null
          geo_entity_id?: string | null
          geo_point?: unknown
          id?: string | null
          is_featured?: boolean | null
          last_availability_confirmed_at?: string | null
          last_reclassified_at?: string | null
          location_id?: string | null
          material_change_hash?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family?:
            | Database["public"]["Enums"]["offering_family_enum"]
            | null
          organisation_id?: string | null
          payment_state?:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          price?: number | null
          price_unit?: string | null
          pricing_snapshot?: Json | null
          publication_state?:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at?: string | null
          quantity_available?: number | null
          quantity_unit?: string | null
          reference?: string | null
          search_vector?: unknown
          seller_profile_id?: string | null
          slug?: string | null
          sold_at?: string | null
          status?: Database["public"]["Enums"]["listing_status_enum"] | null
          title?: string | null
          updated_at?: string | null
          verification_state?:
            | Database["public"]["Enums"]["verification_state_enum"]
            | null
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_business_profile_id_fkey"
            columns: ["business_profile_id"]
            isOneToOne: false
            referencedRelation: "business_profile_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_commercial_bracket_id_fkey"
            columns: ["commercial_bracket_id"]
            isOneToOne: false
            referencedRelation: "commercial_pricing_bracket"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_geo_entity_id_fkey"
            columns: ["geo_entity_id"]
            isOneToOne: false
            referencedRelation: "geographical_entity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profile_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_public: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type_enum"] | null
          county_id: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          is_active: boolean | null
          locality: string | null
          profile_completed: boolean | null
          profile_description: string | null
          profile_image_url: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          county_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          is_active?: boolean | null
          locality?: string | null
          profile_completed?: boolean | null
          profile_description?: string | null
          profile_image_url?: string | null
          username?: string | null
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type_enum"] | null
          county_id?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          is_active?: boolean | null
          locality?: string | null
          profile_completed?: boolean | null
          profile_description?: string | null
          profile_image_url?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_county_id_fkey"
            columns: ["county_id"]
            isOneToOne: false
            referencedRelation: "county"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      set_listing_reaction: {
        Args: {
          p_target_category: Database["public"]["Enums"]["target_category_enum"]
          p_offering_id: string
          p_profile_id: string
          p_reaction?: Database["public"]["Enums"]["reaction_type_enum"] | null
        }
        Returns: {
          reaction: string | null
          like_count: number
          dislike_count: number
        }[]
      }
      set_comment_reaction: {
        Args: {
          p_comment_id: string
          p_profile_id: string
          p_reaction?: Database["public"]["Enums"]["reaction_type_enum"] | null
        }
        Returns: {
          reaction: string | null
          like_count: number
          dislike_count: number
        }[]
      }
      reconcile_interaction_counters: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_scripts_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      apply_behavioural_decay: {
        Args: { p_half_life_days?: number; p_retention_days?: number }
        Returns: number
      }
      authorise_publication: {
        Args: {
          p_actor: string
          p_bypass_reason?: string
          p_listing_id: string
          p_method: string
          p_payment_id?: string
          p_profile_id: string
          p_subscription_id?: string
        }
        Returns: string
      }
      check_rate_limit: {
        Args: {
          p_endpoint: string
          p_identifier: string
          p_max: number
          p_window_minutes: number
        }
        Returns: Json
      }
      reconcile_credit_balance: {
        Args: { p_credit_id?: string }
        Returns: {
          credit_id: string
          profile_id: string
          stored_remaining: number
          computed_remaining: number
          discrepancy: number
          is_consistent: boolean
        }[]
      }
      refund_payment: {
        Args: {
          p_payment_id: string
          p_actor_profile_id: string
          p_reason: string
        }
        Returns: Json
      }
      fix_credit_balance: {
        Args: {
          p_credit_id: string
          p_reason: string
        }
        Returns: undefined
      }
      cleanup_expired_pending_media_uploads: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      cleanup_expired_pending_uploads: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consume_credit_and_publish: {
        Args: {
          p_actor: string
          p_admin_bypass?: boolean
          p_bypass_reason?: string
          p_listing_id: string
          p_profile_id: string
        }
        Returns: string
      }
      consume_credit_atomic: {
        Args: { p_listing_id: string; p_profile_id: string }
        Returns: string
      }
      consume_subscription_and_publish: {
        Args: {
          p_actor: string
          p_admin_bypass?: boolean
          p_bypass_reason?: string
          p_listing_id: string
          p_profile_id: string
        }
        Returns: string
      }
      consume_subscription_listing_atomic: {
        Args: { p_subscription_id: string }
        Returns: boolean
      }
      current_profile_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_profile_is_org_member: {
        Args: { p_min_roles?: string; p_organisation_id: string }
        Returns: boolean
      }
      disablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      fulfil_payment: { Args: { p_payment_id: string }; Returns: undefined }
      geo_entity_is_descendant_of: {
        Args: { p_ancestor: string; p_candidate: string }
        Returns: boolean
      }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      get_admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      get_discovery_feed: {
        Args: {
          p_buyer_profile_id: string
          p_freshness_days?: number
          p_limit?: number
          p_offset?: number
        }
        Returns: Json
      }
      gettransactionid: { Args: Record<PropertyKey, never>; Returns: unknown }
      increment_listing_views: {
        Args: { p_listing_id: string }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      longtransactionsenabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      match_listings_for_saved_search: {
        Args: { p_saved_search_id: string }
        Returns: {
          explanation: string
          listing_id: string
          relevance_score: number
        }[]
      }
      match_saved_searches_for_listing: {
        Args: { p_listing_id: string }
        Returns: number
      }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_full_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_geos_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_revision: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_libjson_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_liblwgeom_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libprotobuf_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libxml_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_proj_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_installed: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_released: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_svn_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_wagyu_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      promote_entity_primary: {
        Args: {
          p_actor_profile_id: string
          p_entity_id: string
          p_entity_type: string
          p_media_id: string
        }
        Returns: undefined
      }
      promote_next_entity_primary: {
        Args: {
          p_actor_profile_id: string
          p_entity_id: string
          p_entity_type: string
        }
        Returns: undefined
      }
      promote_next_primary: {
        Args: { p_listing_id: string }
        Returns: undefined
      }
      promote_primary: {
        Args: { p_image_id: string; p_listing_id: string }
        Returns: undefined
      }
      recommend_listings: {
        Args: {
          p_attributes?: Json
          p_buyer_profile_id?: string
          p_category_id?: string
          p_exclude_listing_ids?: string[]
          p_limit?: number
          p_location_id?: string
          p_max_price?: number
          p_min_price?: number
          p_offset?: number
          p_origin?: unknown
          p_radius_km?: number
          p_subcategory_id?: string
        }
        Returns: Json
      }
      reorder_entity_media: {
        Args: {
          p_actor_profile_id: string
          p_entity_id: string
          p_entity_type: string
          p_ordered_ids: string[]
        }
        Returns: undefined
      }
      resolve_credit_rules: {
        Args: { p_participation_categories: Json }
        Returns: {
          activity: string
          bracket_id: string
          bracket_name: string
          currency: string
          is_applicable: boolean
          token_rate: number
        }[]
      }
      resolve_price: {
        Args: {
          p_action_type: Database["public"]["Enums"]["pricing_action_enum"]
          p_capability: Database["public"]["Enums"]["capability_enum"]
          p_category_id: string
          p_duration_days: number
          p_offering_family: Database["public"]["Enums"]["offering_family_enum"]
          p_subscription_package: Database["public"]["Enums"]["subscription_package_enum"]
        }
        Returns: number
      }
      search_institutional_offerings: {
        Args: {
          p_category_id?: string
          p_county_id?: string
          p_institution_type?: string
          p_limit?: number
          p_max_loan_amount?: number
          p_min_loan_amount?: number
          p_offering_type?: string
          p_offset?: number
          p_query?: string
          p_sort?: string
        }
        Returns: Json
      }
      search_listings: {
        Args: {
          p_attributes?: Json
          p_category_id?: string
          p_condition?: string
          p_county?: string
          p_listing_type?: string
          p_locality?: string
          p_max_price?: number
          p_min_price?: number
          p_origin?: unknown
          p_page?: number
          p_page_size?: number
          p_preferences?: Json
          p_query?: string
          p_radius_km?: number
          p_seller_type?: string
          p_sort?: string
          p_subcategory_id?: string
        }
        Returns: Json
      }
      search_service_offerings: {
        Args: {
          p_buyer_profile_id?: string
          p_category_id?: string
          p_county_id?: string
          p_limit?: number
          p_max_price?: number
          p_min_price?: number
          p_offset?: number
          p_pricing_model?: string
          p_query?: string
          p_sort?: string
        }
        Returns: Json
      }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      transition_institutional_offering_status: {
        Args: {
          p_actor: string
          p_new_status: Database["public"]["Enums"]["offering_status_enum"]
          p_offering_id: string
          p_reason?: string
        }
        Returns: Database["public"]["Enums"]["offering_status_enum"]
      }
      transition_listing_state_5d: {
        Args: {
          p_actor?: string
          p_entitlement_state?: Database["public"]["Enums"]["entitlement_state_enum"]
          p_listing_id: string
          p_moderation_state?: string
          p_payment_state?: Database["public"]["Enums"]["payment_state_enum"]
          p_publication_state?: Database["public"]["Enums"]["publication_state_enum"]
          p_reason?: string
          p_verification_state?: Database["public"]["Enums"]["verification_state_enum"]
        }
        Returns: {
          attributes: NonNullable<Json>
          authorisation_method:
            | Database["public"]["Enums"]["authorisation_method_enum"]
            | null
          business_profile_id: string | null
          category_id: string
          commercial_bracket_id: string | null
          commercial_classification: boolean
          condition: Database["public"]["Enums"]["listing_condition_enum"]
          contact_preferences: NonNullable<Json>
          created_at: string
          currency: string
          deleted_at: string | null
          description: string | null
          entitlement_state: Database["public"]["Enums"]["entitlement_state_enum"]
          expires_at: string | null
          expiry_warning_sent: boolean
          geo_entity_id: string | null
          geo_point: unknown
          id: string
          is_featured: boolean
          last_availability_confirmed_at: string | null
          last_reclassified_at: string | null
          location_id: string | null
          material_change_hash: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          offering_family: Database["public"]["Enums"]["offering_family_enum"]
          organisation_id: string | null
          payment_state:
            | Database["public"]["Enums"]["payment_state_enum"]
            | null
          posting_activity:
            | Database["public"]["Enums"]["posting_activity_enum"]
            | null
          price: number
          price_unit: string | null
          pricing_snapshot: Json | null
          publication_state:
            | Database["public"]["Enums"]["publication_state_enum"]
            | null
          published_at: string | null
          quantity_available: number | null
          quantity_unit: string | null
          reference: string
          search_vector: unknown
          seller_profile_id: string
          slug: string
          sold_at: string | null
          status: Database["public"]["Enums"]["listing_status_enum"]
          title: string
          updated_at: string
          verification_state: Database["public"]["Enums"]["verification_state_enum"]
          views_count: number
        }
        SetofOptions: {
          from: "*"
          to: "listing"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      transition_listing_status: {
        Args: {
          p_actor: string
          p_listing_id: string
          p_new_status: string
          p_reason?: string
        }
        Returns: string
      }
      transition_service_offering_status: {
        Args: {
          p_actor: string
          p_new_status: Database["public"]["Enums"]["offering_status_enum"]
          p_offering_id: string
          p_reason?: string
        }
        Returns: Database["public"]["Enums"]["offering_status_enum"]
      }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      account_type_enum: "individual" | "business" | "service_provider"
      activity_label_enum:
        | "farmer_livestock_keeper"
        | "produce_trader"
        | "input_supplier"
        | "equipment_dealer"
        | "service_provider"
        | "cooperative_sacco"
        | "agricultural_institution"
        | "other"
      alert_frequency_enum: "instant" | "daily" | "weekly" | "disabled"
      application_method_enum: "external_redirect" | "contact_enquiry"
      attribute_data_type_enum: "text" | "number" | "select" | "boolean"
      audit_pass_status_enum: "pass" | "fail" | "partial"
      audit_persona_enum: "buyer" | "seller" | "administrator"
      authorisation_method_enum:
        | "credits"
        | "direct_payment"
        | "free_entitlement"
        | "admin_exemption"
      behavioural_event_type_enum:
        | "search_executed"
        | "filters_selected"
        | "listing_viewed"
        | "listing_saved"
        | "seller_contacted"
        | "enquiry_made"
        | "negative_feedback"
        | "recommendation_dismissed"
        | "recommendation_click"
        | "saved_search_create"
        | "category_explored"
        | "listing_unsave"
        | "listing_liked"
        | "listing_disliked"
        | "comment_posted"
        | "comment_liked"
      target_category_enum: "listing" | "service_offering" | "institutional_offering"
      reaction_type_enum: "like" | "dislike"
      comment_status_enum: "visible" | "hidden" | "removed"
      comment_report_reason_enum:
        | "unrelated_advertisement"
        | "spam"
        | "fraudulent_promotion"
        | "harassment"
        | "abuse"
        | "misleading_information"
        | "inappropriate_content"
        | "other"
      comment_moderation_action_enum: "hide" | "remove" | "restore"
      share_method_enum: "native" | "copy_link" | "whatsapp" | "other"
      share_status_enum: "initiated" | "completed"
      filter_category_enum:
        | "pricing"
        | "contact_solicitation"
        | "listing_circumvention"
        | "circumvention_attempt"
        | "duplicate"
        | "spam"
        | "internal_error"
      buyer_request_status_enum:
        | "active"
        | "paused"
        | "fulfilled"
        | "expired"
        | "deleted"
      capability_enum:
        | "buyer"
        | "individual_seller"
        | "business_seller"
        | "service_provider"
        | "supplier"
        | "institution_representative"
        | "organisation_administrator"
      category_relationship_type_enum: "directional" | "bidirectional"
      commercial_bracket_enum:
        | "farmer_producer"
        | "supplier_dealer"
        | "service_provider"
        | "institution_financial"
      contact_method_enum: "telephone" | "whatsapp"
      credit_transaction_type_enum:
        | "purchase"
        | "consumption"
        | "refund"
        | "administrative_adjustment"
      entitlement_state_enum:
        | "not_applicable"
        | "eligible"
        | "consumed"
        | "exhausted"
      fulfilment_status_enum: "pending" | "fulfilled" | "failed"
      geo_entity_type_enum:
        | "country"
        | "region"
        | "county"
        | "constituency"
        | "sub_county"
        | "ward"
        | "locality"
      institutional_offering_type_enum:
        | "loan"
        | "financing_programme"
        | "savings_product"
        | "insurance_product"
        | "cooperative_programme"
        | "grant_initiative"
      invitation_status_enum: "pending" | "accepted" | "expired" | "cancelled"
      listing_condition_enum: "new" | "used" | "refurbished" | "not_applicable"
      listing_status_enum:
        | "draft"
        | "awaiting_payment"
        | "payment_processing"
        | "pending_review"
        | "active"
        | "rejected"
        | "sold"
        | "expired"
        | "suspended"
        | "corrections_requested"
        | "paused"
      member_status_enum: "active" | "invited" | "removed"
      moderation_status_enum:
        | "pending_review"
        | "approved"
        | "rejected"
        | "corrections_requested"
      notification_type_enum:
        | "listing_submitted"
        | "payment_confirmed"
        | "moderation_approved"
        | "moderation_rejected"
        | "corrections_requested"
        | "listing_expiry"
        | "renewal"
        | "account_event"
        | "saved_search_match"
        | "comment_received"
        | "reply_received"
        | "comment_moderation"
      offering_family_enum:
        | "physical_product"
        | "professional_service"
        | "institutional_offer"
      offering_status_enum:
        | "draft"
        | "awaiting_payment"
        | "pending_review"
        | "active"
        | "rejected"
        | "paused"
        | "suspended"
        | "archived"
      organisation_role_enum:
        | "owner"
        | "administrator"
        | "manager"
        | "staff_member"
        | "listing_manager"
        | "authorised_representative"
      organisation_status_enum: "active" | "suspended" | "dissolved"
      organisation_type_enum:
        | "business"
        | "supplier"
        | "professional_practice"
        | "veterinary_clinic"
        | "sacco"
        | "bank"
        | "microfinance"
        | "insurance"
        | "cooperative"
        | "development_organisation"
        | "programme"
      payment_provider_enum: "mpesa_daraja"
      payment_purpose_enum:
        | "listing_fee"
        | "credit_bundle"
        | "featured_upgrade"
        | "business_subscription"
        | "renewal"
      payment_state_enum:
        | "unpaid"
        | "pending"
        | "paid"
        | "failed"
        | "refunded"
        | "reversed"
      payment_status_enum:
        | "initiated"
        | "pending"
        | "successful"
        | "failed"
        | "cancelled"
        | "refunded"
        | "reversed"
      posting_activity_enum:
        | "sell_produce"
        | "sell_livestock"
        | "advertise_inputs"
        | "advertise_equipment"
        | "offer_service"
        | "publish_institutional_offering"
        | "start_discussion"
        | "other"
      pricing_action_enum:
        | "listing_fee"
        | "featured_upgrade"
        | "renewal"
        | "subscription"
        | "advertising_fee"
      publication_state_enum:
        | "draft"
        | "unpublished"
        | "published"
        | "paused"
        | "expired"
      recommendation_feedback_type_enum: "dismissed" | "not_relevant" | "useful"
      recommendation_source_enum:
        | "search_result"
        | "discovery_feed"
        | "saved_search_match"
        | "related_category"
      recommendation_weight_key_enum:
        | "category_match"
        | "geographic_relevance"
        | "attribute_compatibility"
        | "price_compatibility"
        | "listing_freshness"
        | "seller_reliability"
      report_reason_enum:
        | "inaccurate_description"
        | "prohibited_item"
        | "spam_or_fraud"
        | "inappropriate_content"
        | "price_manipulation"
        | "counterfeit_goods"
        | "other"
      report_status_enum: "open" | "assigned" | "resolved" | "dismissed"
      service_pricing_model_enum:
        | "fixed_price"
        | "starting_price"
        | "hourly_rate"
        | "per_acre_rate"
        | "per_animal_rate"
        | "consultation_fee"
        | "quote_required"
      subscription_package_enum: "starter" | "growth" | "premium"
      subscription_status_enum: "active" | "expired" | "cancelled" | "suspended"
      support_ticket_status_enum: "open" | "in_progress" | "resolved" | "closed"
      ui_alignment_status_enum:
        | "fully_functional"
        | "visually_present_non_functional"
        | "functional_no_ui"
        | "backend_no_ui"
        | "decorative"
      ui_control_type_enum:
        | "button"
        | "form"
        | "filter"
        | "search_field"
        | "sort_control"
        | "pagination"
        | "dashboard_statistic"
        | "admin_action"
        | "link"
      verification_review_decision_enum:
        | "approved"
        | "rejected"
        | "corrections_requested"
      verification_state_enum:
        | "unverified"
        | "pending"
        | "verified"
        | "rejected"
      verification_status_enum:
        | "pending"
        | "verified"
        | "rejected"
        | "unverified"
        | "pending_verification"
        | "suspended"
      verification_submission_status_enum:
        | "draft"
        | "submitted"
        | "under_review"
        | "approved"
        | "rejected"
        | "corrections_required"
        | "resubmitted"
        | "expired"
      verification_type_enum: "business" | "professional" | "institution"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_type_enum: ["individual", "business", "service_provider"],
      activity_label_enum: [
        "farmer_livestock_keeper",
        "produce_trader",
        "input_supplier",
        "equipment_dealer",
        "service_provider",
        "cooperative_sacco",
        "agricultural_institution",
        "other",
      ],
      alert_frequency_enum: ["instant", "daily", "weekly", "disabled"],
      application_method_enum: ["external_redirect", "contact_enquiry"],
      attribute_data_type_enum: ["text", "number", "select", "boolean"],
      audit_pass_status_enum: ["pass", "fail", "partial"],
      audit_persona_enum: ["buyer", "seller", "administrator"],
      authorisation_method_enum: [
        "credits",
        "direct_payment",
        "free_entitlement",
        "admin_exemption",
      ],
      behavioural_event_type_enum: [
        "search_executed",
        "filters_selected",
        "listing_viewed",
        "listing_saved",
        "seller_contacted",
        "enquiry_made",
        "negative_feedback",
        "recommendation_dismissed",
        "recommendation_click",
        "saved_search_create",
        "category_explored",
        "listing_unsave",
        "listing_liked",
        "listing_disliked",
        "comment_posted",
        "comment_liked",
      ],
      target_category_enum: ["listing", "service_offering", "institutional_offering"],
      reaction_type_enum: ["like", "dislike"],
      comment_status_enum: ["visible", "hidden", "removed"],
      comment_report_reason_enum: [
        "unrelated_advertisement",
        "spam",
        "fraudulent_promotion",
        "harassment",
        "abuse",
        "misleading_information",
        "inappropriate_content",
        "other",
      ],
      comment_moderation_action_enum: ["hide", "remove", "restore"],
      share_method_enum: ["native", "copy_link", "whatsapp", "other"],
      share_status_enum: ["initiated", "completed"],
      filter_category_enum: [
        "pricing",
        "contact_solicitation",
        "listing_circumvention",
        "circumvention_attempt",
        "duplicate",
        "spam",
        "internal_error",
      ],
      buyer_request_status_enum: [
        "active",
        "paused",
        "fulfilled",
        "expired",
        "deleted",
      ],
      capability_enum: [
        "buyer",
        "individual_seller",
        "business_seller",
        "service_provider",
        "supplier",
        "institution_representative",
        "organisation_administrator",
      ],
      category_relationship_type_enum: ["directional", "bidirectional"],
      commercial_bracket_enum: [
        "farmer_producer",
        "supplier_dealer",
        "service_provider",
        "institution_financial",
      ],
      contact_method_enum: ["telephone", "whatsapp"],
      credit_transaction_type_enum: [
        "purchase",
        "consumption",
        "refund",
        "administrative_adjustment",
      ],
      entitlement_state_enum: [
        "not_applicable",
        "eligible",
        "consumed",
        "exhausted",
      ],
      fulfilment_status_enum: ["pending", "fulfilled", "failed"],
      geo_entity_type_enum: [
        "country",
        "region",
        "county",
        "constituency",
        "sub_county",
        "ward",
        "locality",
      ],
      institutional_offering_type_enum: [
        "loan",
        "financing_programme",
        "savings_product",
        "insurance_product",
        "cooperative_programme",
        "grant_initiative",
      ],
      invitation_status_enum: ["pending", "accepted", "expired", "cancelled"],
      listing_condition_enum: ["new", "used", "refurbished", "not_applicable"],
      listing_status_enum: [
        "draft",
        "awaiting_payment",
        "payment_processing",
        "pending_review",
        "active",
        "rejected",
        "sold",
        "expired",
        "suspended",
        "corrections_requested",
        "paused",
      ],
      member_status_enum: ["active", "invited", "removed"],
      moderation_status_enum: [
        "pending_review",
        "approved",
        "rejected",
        "corrections_requested",
      ],
      notification_type_enum: [
        "listing_submitted",
        "payment_confirmed",
        "moderation_approved",
        "moderation_rejected",
        "corrections_requested",
        "listing_expiry",
        "renewal",
        "account_event",
        "saved_search_match",
        "comment_received",
        "reply_received",
        "comment_moderation",
      ],
      offering_family_enum: [
        "physical_product",
        "professional_service",
        "institutional_offer",
      ],
      offering_status_enum: [
        "draft",
        "awaiting_payment",
        "pending_review",
        "active",
        "rejected",
        "paused",
        "suspended",
        "archived",
      ],
      organisation_role_enum: [
        "owner",
        "administrator",
        "manager",
        "staff_member",
        "listing_manager",
        "authorised_representative",
      ],
      organisation_status_enum: ["active", "suspended", "dissolved"],
      organisation_type_enum: [
        "business",
        "supplier",
        "professional_practice",
        "veterinary_clinic",
        "sacco",
        "bank",
        "microfinance",
        "insurance",
        "cooperative",
        "development_organisation",
        "programme",
      ],
      payment_provider_enum: ["mpesa_daraja"],
      payment_purpose_enum: [
        "listing_fee",
        "credit_bundle",
        "featured_upgrade",
        "business_subscription",
        "renewal",
      ],
      payment_state_enum: [
        "unpaid",
        "pending",
        "paid",
        "failed",
        "refunded",
        "reversed",
      ],
      payment_status_enum: [
        "initiated",
        "pending",
        "successful",
        "failed",
        "cancelled",
        "refunded",
        "reversed",
      ],
      posting_activity_enum: [
        "sell_produce",
        "sell_livestock",
        "advertise_inputs",
        "advertise_equipment",
        "offer_service",
        "publish_institutional_offering",
        "start_discussion",
        "other",
      ],
      pricing_action_enum: [
        "listing_fee",
        "featured_upgrade",
        "renewal",
        "subscription",
        "advertising_fee",
      ],
      publication_state_enum: [
        "draft",
        "unpublished",
        "published",
        "paused",
        "expired",
      ],
      recommendation_feedback_type_enum: [
        "dismissed",
        "not_relevant",
        "useful",
      ],
      recommendation_source_enum: [
        "search_result",
        "discovery_feed",
        "saved_search_match",
        "related_category",
      ],
      recommendation_weight_key_enum: [
        "category_match",
        "geographic_relevance",
        "attribute_compatibility",
        "price_compatibility",
        "listing_freshness",
        "seller_reliability",
      ],
      report_reason_enum: [
        "inaccurate_description",
        "prohibited_item",
        "spam_or_fraud",
        "inappropriate_content",
        "price_manipulation",
        "counterfeit_goods",
        "other",
      ],
      report_status_enum: ["open", "assigned", "resolved", "dismissed"],
      service_pricing_model_enum: [
        "fixed_price",
        "starting_price",
        "hourly_rate",
        "per_acre_rate",
        "per_animal_rate",
        "consultation_fee",
        "quote_required",
      ],
      subscription_package_enum: ["starter", "growth", "premium"],
      subscription_status_enum: ["active", "expired", "cancelled", "suspended"],
      support_ticket_status_enum: ["open", "in_progress", "resolved", "closed"],
      ui_alignment_status_enum: [
        "fully_functional",
        "visually_present_non_functional",
        "functional_no_ui",
        "backend_no_ui",
        "decorative",
      ],
      ui_control_type_enum: [
        "button",
        "form",
        "filter",
        "search_field",
        "sort_control",
        "pagination",
        "dashboard_statistic",
        "admin_action",
        "link",
      ],
      verification_review_decision_enum: [
        "approved",
        "rejected",
        "corrections_requested",
      ],
      verification_state_enum: [
        "unverified",
        "pending",
        "verified",
        "rejected",
      ],
      verification_status_enum: [
        "pending",
        "verified",
        "rejected",
        "unverified",
        "pending_verification",
        "suspended",
      ],
      verification_submission_status_enum: [
        "draft",
        "submitted",
        "under_review",
        "approved",
        "rejected",
        "corrections_required",
        "resubmitted",
        "expired",
      ],
      verification_type_enum: ["business", "professional", "institution"],
    },
  },
} as const
