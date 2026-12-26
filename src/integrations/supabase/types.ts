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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      apex_revenue: {
        Row: {
          amount: number
          brand: string
          created_at: string
          created_by: string | null
          description: string | null
          driver_id: string | null
          id: string
          month: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          brand: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id?: string | null
          id?: string
          month: string
        }
        Update: {
          amount?: number
          brand?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id?: string | null
          id?: string
          month?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_revenue_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      business_bookings_config: {
        Row: {
          created_at: string
          description: string | null
          extra_hour_rate: number | null
          id: string
          included_waiting_minutes: number | null
          is_active: boolean
          max_hours: number | null
          name: string
          price: number
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          extra_hour_rate?: number | null
          id?: string
          included_waiting_minutes?: number | null
          is_active?: boolean
          max_hours?: number | null
          name: string
          price: number
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          extra_hour_rate?: number | null
          id?: string
          included_waiting_minutes?: number | null
          is_active?: boolean
          max_hours?: number | null
          name?: string
          price?: number
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_riders: {
        Row: {
          business_owner_id: string
          id: string
          invited_at: string
          rider_user_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_owner_id: string
          id?: string
          invited_at?: string
          rider_user_id: string
          status?: string
        }
        Update: {
          business_owner_id?: string
          id?: string
          invited_at?: string
          rider_user_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_riders_business_owner_id_fkey"
            columns: ["business_owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_riders_rider_user_id_fkey"
            columns: ["rider_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_entries: {
        Row: {
          buffer_minutes: number | null
          created_at: string
          end_time: string
          entry_type: string
          id: string
          notes: string | null
          ride_id: string | null
          start_time: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          buffer_minutes?: number | null
          created_at?: string
          end_time: string
          entry_type?: string
          id?: string
          notes?: string | null
          ride_id?: string | null
          start_time: string
          vehicle_id: string
        }
        Update: {
          buffer_minutes?: number | null
          created_at?: string
          end_time?: string
          entry_type?: string
          id?: string
          notes?: string | null
          ride_id?: string | null
          start_time?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_entries_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_entries_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      chiron_attempts: {
        Row: {
          created_at: string
          duration_ms: number | null
          environment: string | null
          error_codes: string[] | null
          error_message: string | null
          event_type: string
          http_status: number | null
          id: string
          outbox_id: string
          request_payload: Json | null
          response_payload: Json | null
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          environment?: string | null
          error_codes?: string[] | null
          error_message?: string | null
          event_type: string
          http_status?: number | null
          id?: string
          outbox_id: string
          request_payload?: Json | null
          response_payload?: Json | null
          ride_id: string
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          environment?: string | null
          error_codes?: string[] | null
          error_message?: string | null
          event_type?: string
          http_status?: number | null
          id?: string
          outbox_id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chiron_attempts_outbox_id_fkey"
            columns: ["outbox_id"]
            isOneToOne: false
            referencedRelation: "chiron_outbox"
            referencedColumns: ["id"]
          },
        ]
      }
      chiron_corrections: {
        Row: {
          codes: string[] | null
          created_at: string
          environment: string | null
          event_type: string
          http_status: number | null
          id: string
          outcome: string | null
          reason: string
          request_body: string | null
          requested_by: string
          response: Json | null
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          codes?: string[] | null
          created_at?: string
          environment?: string | null
          event_type: string
          http_status?: number | null
          id?: string
          outcome?: string | null
          reason: string
          request_body?: string | null
          requested_by: string
          response?: Json | null
          ride_id: string
        }
        Update: {
          codes?: string[] | null
          created_at?: string
          environment?: string | null
          event_type?: string
          http_status?: number | null
          id?: string
          outcome?: string | null
          reason?: string
          request_body?: string | null
          requested_by?: string
          response?: Json | null
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chiron_corrections_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      chiron_logs: {
        Row: {
          created_at: string
          error_message: string | null
          event_type: string
          http_status: number | null
          id: string
          request_payload: Json | null
          response_payload: Json | null
          ride_id: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          event_type: string
          http_status?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          ride_id: string
          success?: boolean
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_type?: string
          http_status?: number | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          ride_id?: string
          success?: boolean
        }
        Relationships: []
      }
      chiron_outbox: {
        Row: {
          attempts: number
          broncreatiedatum: string
          created_at: string
          deadline_at: string
          event_at: string | null
          event_type: string
          id: string
          last_error_code: string | null
          last_error_message: string | null
          last_http_status: number | null
          next_attempt_at: string
          payload: Json | null
          request_body: string | null
          ride_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          broncreatiedatum?: string
          created_at?: string
          deadline_at: string
          event_at?: string | null
          event_type: string
          id?: string
          last_error_code?: string | null
          last_error_message?: string | null
          last_http_status?: number | null
          next_attempt_at?: string
          payload?: Json | null
          request_body?: string | null
          ride_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          broncreatiedatum?: string
          created_at?: string
          deadline_at?: string
          event_at?: string | null
          event_type?: string
          id?: string
          last_error_code?: string | null
          last_error_message?: string | null
          last_http_status?: number | null
          next_attempt_at?: string
          payload?: Json | null
          request_body?: string | null
          ride_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chiron_outbox_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      chiron_settings: {
        Row: {
          id: number
          outbox_environment: string
          sender_mode: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          outbox_environment?: string
          sender_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          outbox_environment?: string
          sender_mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      chiron_test_runs: {
        Row: {
          created_at: string
          expected: string | null
          http_status: number | null
          id: string
          matches: boolean | null
          outcome: string | null
          request_body: string | null
          response: Json | null
          run_id: string
          scenario: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expected?: string | null
          http_status?: number | null
          id?: string
          matches?: boolean | null
          outcome?: string | null
          request_body?: string | null
          response?: Json | null
          run_id: string
          scenario: string
        }
        Update: {
          created_at?: string
          expected?: string | null
          http_status?: number | null
          id?: string
          matches?: boolean | null
          outcome?: string | null
          request_body?: string | null
          response?: Json | null
          run_id?: string
          scenario?: string
        }
        Relationships: []
      }
      cost_split_periods: {
        Row: {
          car_base_driver_id: string | null
          created_at: string
          created_by: string | null
          driver_ids: string[]
          end_month: string | null
          id: string
          start_month: string
        }
        ComputedFields: never
        Insert: {
          car_base_driver_id?: string | null
          created_at?: string
          created_by?: string | null
          driver_ids?: string[]
          end_month?: string | null
          id?: string
          start_month: string
        }
        Update: {
          car_base_driver_id?: string | null
          created_at?: string
          created_by?: string | null
          driver_ids?: string[]
          end_month?: string | null
          id?: string
          start_month?: string
        }
        Relationships: [
          {
            foreignKeyName: "cost_split_periods_car_base_driver_id_fkey"
            columns: ["car_base_driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_discounts: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          id: string
          is_active: boolean
          max_uses: number | null
          reason: string | null
          times_used: number
          updated_at: string
          valid_from: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id: string
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          id?: string
          is_active?: boolean
          max_uses?: number | null
          reason?: string | null
          times_used?: number
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          id?: string
          is_active?: boolean
          max_uses?: number | null
          reason?: string | null
          times_used?: number
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_discounts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_preferences: {
        Row: {
          created_at: string
          driver_communication: string | null
          favorite_locations: Json | null
          id: string
          music_genres: string[] | null
          music_preference: string | null
          playlist_links: Json | null
          silent_ride: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_communication?: string | null
          favorite_locations?: Json | null
          id?: string
          music_genres?: string[] | null
          music_preference?: string | null
          playlist_links?: Json | null
          silent_ride?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          driver_communication?: string | null
          favorite_locations?: Json | null
          id?: string
          music_genres?: string[] | null
          music_preference?: string | null
          playlist_links?: Json | null
          silent_ride?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      driver_availability: {
        Row: {
          created_at: string | null
          day_of_week: number | null
          driver_id: string
          end_time: string
          id: string
          is_available: boolean | null
          is_recurring: boolean | null
          specific_date: string | null
          start_time: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          day_of_week?: number | null
          driver_id: string
          end_time: string
          id?: string
          is_available?: boolean | null
          is_recurring?: boolean | null
          specific_date?: string | null
          start_time: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_of_week?: number | null
          driver_id?: string
          end_time?: string
          id?: string
          is_available?: boolean | null
          is_recurring?: boolean | null
          specific_date?: string | null
          start_time?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_availability_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_balance_entries: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          driver_id: string
          id: string
          month: string
          note: string | null
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          driver_id: string
          id?: string
          month: string
          note?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          type: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          driver_id?: string
          id?: string
          month?: string
          note?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_balance_entries_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_balance_settings: {
        Row: {
          driver_id: string
          exit_date: string | null
          reference_end: string
          reference_start: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          driver_id: string
          exit_date?: string | null
          reference_end?: string
          reference_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          driver_id?: string
          exit_date?: string | null
          reference_end?: string
          reference_start?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_balance_settings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: true
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_current_account_entries: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          driver_id: string
          entry_date: string
          id: string
          note: string | null
          revoke_reason: string | null
          revoked_at: string | null
          revoked_by: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          driver_id: string
          entry_date: string
          id?: string
          note?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          type: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          driver_id?: string
          entry_date?: string
          id?: string
          note?: string | null
          revoke_reason?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_current_account_entries_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_daily_receipts: {
        Row: {
          amount: number
          created_at: string
          date: string
          driver_id: string
          hours_worked: number | null
          id: string
          km_driven: number | null
          notes: string | null
          odometer_end: number | null
          odometer_start: number | null
          ride_count: number | null
          screenshot_url: string | null
          updated_at: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          date: string
          driver_id: string
          hours_worked?: number | null
          id?: string
          km_driven?: never
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          ride_count?: number | null
          screenshot_url?: string | null
          updated_at?: string
          vehicle_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          driver_id?: string
          hours_worked?: number | null
          id?: string
          km_driven?: never
          notes?: string | null
          odometer_end?: number | null
          odometer_start?: number | null
          ride_count?: number | null
          screenshot_url?: string | null
          updated_at?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_daily_receipts_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_daily_receipts_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          created_at: string
          current_lat: number | null
          current_lng: number | null
          id: string
          last_location_update: string | null
          license_number: string | null
          profile_id: string
          rating: number | null
          status: Database["public"]["Enums"]["driver_status"]
          total_rides: number | null
          uber_rating: number | null
          uber_total_ratings: number | null
          updated_at: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          id?: string
          last_location_update?: string | null
          license_number?: string | null
          profile_id: string
          rating?: number | null
          status?: Database["public"]["Enums"]["driver_status"]
          total_rides?: number | null
          uber_rating?: number | null
          uber_total_ratings?: number | null
          updated_at?: string
          vehicle_id?: string | null
        }
        Update: {
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          id?: string
          last_location_update?: string | null
          license_number?: string | null
          profile_id?: string
          rating?: number | null
          status?: Database["public"]["Enums"]["driver_status"]
          total_rides?: number | null
          uber_rating?: number | null
          uber_total_ratings?: number | null
          updated_at?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          email_type: string
          error_message: string | null
          id: string
          recipient_email: string
          resend_id: string | null
          ride_id: string | null
          sent_at: string | null
          status: string | null
          subject: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          email_type: string
          error_message?: string | null
          id?: string
          recipient_email: string
          resend_id?: string | null
          ride_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
          user_id?: string | null
        }
        Update: {
          email_type?: string
          error_message?: string | null
          id?: string
          recipient_email?: string
          resend_id?: string | null
          ride_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_locations: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          lat: number
          lng: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          lat: number
          lng: number
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          lat?: number
          lng?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      integration_secrets: {
        Row: {
          name: string
          secret: string
        }
        ComputedFields: never
        Insert: {
          name: string
          secret: string
        }
        Update: {
          name?: string
          secret?: string
        }
        Relationships: []
      }
      invoice_items: {
        Row: {
          amount: number
          description: string | null
          id: string
          invoice_id: string
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          description?: string | null
          id?: string
          invoice_id: string
          ride_id: string
        }
        Update: {
          amount?: number
          description?: string | null
          id?: string
          invoice_id?: string
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_excl_vat: number | null
          created_at: string
          due_date: string
          id: string
          invoice_number: string
          pdf_url: string | null
          period_end: string
          period_start: string
          status: Database["public"]["Enums"]["invoice_status"]
          stripe_invoice_id: string | null
          total_amount: number
          user_id: string
          vat_amount: number | null
        }
        ComputedFields: never
        Insert: {
          amount_excl_vat?: number | null
          created_at?: string
          due_date: string
          id?: string
          invoice_number: string
          pdf_url?: string | null
          period_end: string
          period_start: string
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_invoice_id?: string | null
          total_amount?: number
          user_id: string
          vat_amount?: number | null
        }
        Update: {
          amount_excl_vat?: number | null
          created_at?: string
          due_date?: string
          id?: string
          invoice_number?: string
          pdf_url?: string | null
          period_end?: string
          period_start?: string
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_invoice_id?: string | null
          total_amount?: number
          user_id?: string
          vat_amount?: number | null
        }
        Relationships: []
      }
      monthly_costs: {
        Row: {
          activity: string | null
          allocation: string
          amount: number
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          driver_id: string | null
          id: string
          month: string
        }
        ComputedFields: never
        Insert: {
          activity?: string | null
          allocation?: string
          amount: number
          category: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id?: string | null
          id?: string
          month: string
        }
        Update: {
          activity?: string | null
          allocation?: string
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id?: string | null
          id?: string
          month?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_costs_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_external_revenue: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          driver_id: string
          end_month: string
          external_id: string | null
          id: string
          month: string | null
          source: string
          start_month: string
          sync_source: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id: string
          end_month: string
          external_id?: string | null
          id?: string
          month?: string | null
          source: string
          start_month: string
          sync_source?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          driver_id?: string
          end_month?: string
          external_id?: string | null
          id?: string
          month?: string | null
          source?: string
          start_month?: string
          sync_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monthly_external_revenue_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          ride_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          ride_id?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          ride_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          card_brand: string
          card_exp_month: number
          card_exp_year: number
          card_last4: string
          created_at: string
          id: string
          is_default: boolean | null
          stripe_payment_method_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_brand: string
          card_exp_month: number
          card_exp_year: number
          card_last4: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          stripe_payment_method_id: string
          user_id: string
        }
        Update: {
          card_brand?: string
          card_exp_month?: number
          card_exp_year?: number
          card_last4?: string
          created_at?: string
          id?: string
          is_default?: boolean | null
          stripe_payment_method_id?: string
          user_id?: string
        }
        Relationships: []
      }
      pricing_config: {
        Row: {
          airport_free_waiting_minutes: number | null
          airport_surcharge: number | null
          airport_surcharge_from: number | null
          airport_surcharge_to: number | null
          base_new_ride_probability: number | null
          base_price: number
          cancellation_fee: number | null
          created_at: string
          depreciation_per_km: number | null
          driver_cost_per_hour: number | null
          empty_km_cost: number | null
          eta_discount_enabled: boolean | null
          eta_discount_max_percent: number | null
          event_factor: number | null
          free_waiting_minutes: number | null
          fuel_cost_per_km: number | null
          hourly_rate: number | null
          hq_location: Json | null
          id: string
          insurance_cost_per_hour: number | null
          is_active: boolean
          license_cost_per_hour: number | null
          maintenance_cost_per_km: number | null
          max_surge_multiplier: number | null
          min_business_margin_percent: number | null
          min_driver_revenue_per_hour: number | null
          min_surge_multiplier: number | null
          name: string
          night_surcharge_percent: number | null
          no_show_fee: number | null
          peak_hour_factor: number | null
          platform_cost_per_hour: number | null
          price_per_km: number
          price_per_minute: number
          surge_enabled: boolean | null
          target_profit_per_ride: number | null
          tire_wear_per_km: number | null
          traffic_factor: number | null
          updated_at: string
          waiting_notification_threshold: number | null
          waiting_price_per_minute: number | null
          weather_factor: number | null
          weekend_surcharge_percent: number | null
        }
        ComputedFields: never
        Insert: {
          airport_free_waiting_minutes?: number | null
          airport_surcharge?: number | null
          airport_surcharge_from?: number | null
          airport_surcharge_to?: number | null
          base_new_ride_probability?: number | null
          base_price?: number
          cancellation_fee?: number | null
          created_at?: string
          depreciation_per_km?: number | null
          driver_cost_per_hour?: number | null
          empty_km_cost?: number | null
          eta_discount_enabled?: boolean | null
          eta_discount_max_percent?: number | null
          event_factor?: number | null
          free_waiting_minutes?: number | null
          fuel_cost_per_km?: number | null
          hourly_rate?: number | null
          hq_location?: Json | null
          id?: string
          insurance_cost_per_hour?: number | null
          is_active?: boolean
          license_cost_per_hour?: number | null
          maintenance_cost_per_km?: number | null
          max_surge_multiplier?: number | null
          min_business_margin_percent?: number | null
          min_driver_revenue_per_hour?: number | null
          min_surge_multiplier?: number | null
          name?: string
          night_surcharge_percent?: number | null
          no_show_fee?: number | null
          peak_hour_factor?: number | null
          platform_cost_per_hour?: number | null
          price_per_km?: number
          price_per_minute?: number
          surge_enabled?: boolean | null
          target_profit_per_ride?: number | null
          tire_wear_per_km?: number | null
          traffic_factor?: number | null
          updated_at?: string
          waiting_notification_threshold?: number | null
          waiting_price_per_minute?: number | null
          weather_factor?: number | null
          weekend_surcharge_percent?: number | null
        }
        Update: {
          airport_free_waiting_minutes?: number | null
          airport_surcharge?: number | null
          airport_surcharge_from?: number | null
          airport_surcharge_to?: number | null
          base_new_ride_probability?: number | null
          base_price?: number
          cancellation_fee?: number | null
          created_at?: string
          depreciation_per_km?: number | null
          driver_cost_per_hour?: number | null
          empty_km_cost?: number | null
          eta_discount_enabled?: boolean | null
          eta_discount_max_percent?: number | null
          event_factor?: number | null
          free_waiting_minutes?: number | null
          fuel_cost_per_km?: number | null
          hourly_rate?: number | null
          hq_location?: Json | null
          id?: string
          insurance_cost_per_hour?: number | null
          is_active?: boolean
          license_cost_per_hour?: number | null
          maintenance_cost_per_km?: number | null
          max_surge_multiplier?: number | null
          min_business_margin_percent?: number | null
          min_driver_revenue_per_hour?: number | null
          min_surge_multiplier?: number | null
          name?: string
          night_surcharge_percent?: number | null
          no_show_fee?: number | null
          peak_hour_factor?: number | null
          platform_cost_per_hour?: number | null
          price_per_km?: number
          price_per_minute?: number
          surge_enabled?: boolean | null
          target_profit_per_ride?: number | null
          tire_wear_per_km?: number | null
          traffic_factor?: number | null
          updated_at?: string
          waiting_notification_threshold?: number | null
          waiting_price_per_minute?: number | null
          weather_factor?: number | null
          weekend_surcharge_percent?: number | null
        }
        Relationships: []
      }
      pricing_zones: {
        Row: {
          center_lat: number | null
          center_lng: number | null
          coordinates: Json | null
          created_at: string | null
          demand_score: number | null
          id: string
          is_active: boolean | null
          multiplier: number | null
          name: string
          new_ride_probability: number | null
          pricing_config_id: string
          radius_km: number | null
          supply_score: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          center_lat?: number | null
          center_lng?: number | null
          coordinates?: Json | null
          created_at?: string | null
          demand_score?: number | null
          id?: string
          is_active?: boolean | null
          multiplier?: number | null
          name: string
          new_ride_probability?: number | null
          pricing_config_id: string
          radius_km?: number | null
          supply_score?: number | null
          updated_at?: string | null
        }
        Update: {
          center_lat?: number | null
          center_lng?: number | null
          coordinates?: Json | null
          created_at?: string | null
          demand_score?: number | null
          id?: string
          is_active?: boolean | null
          multiplier?: number | null
          name?: string
          new_ride_probability?: number | null
          pricing_config_id?: string
          radius_km?: number | null
          supply_score?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pricing_zones_pricing_config_id_fkey"
            columns: ["pricing_config_id"]
            isOneToOne: false
            referencedRelation: "pricing_config"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_zones_pricing_config_id_fkey"
            columns: ["pricing_config_id"]
            isOneToOne: false
            referencedRelation: "pricing_config_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          billing_address: string | null
          can_pay_cash: boolean | null
          company_name: string | null
          company_vat: string | null
          completed_rides_count: number | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          invoice_preference:
            | Database["public"]["Enums"]["invoice_preference_type"]
            | null
          is_business_account: boolean | null
          phone: string | null
          preferred_language: string | null
          stripe_customer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_address?: string | null
          can_pay_cash?: boolean | null
          company_name?: string | null
          company_vat?: string | null
          completed_rides_count?: number | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          invoice_preference?:
            | Database["public"]["Enums"]["invoice_preference_type"]
            | null
          is_business_account?: boolean | null
          phone?: string | null
          preferred_language?: string | null
          stripe_customer_id?: string | null
          updated_at?: string
        }
        Update: {
          billing_address?: string | null
          can_pay_cash?: boolean | null
          company_name?: string | null
          company_vat?: string | null
          completed_rides_count?: number | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          invoice_preference?:
            | Database["public"]["Enums"]["invoice_preference_type"]
            | null
          is_business_account?: boolean | null
          phone?: string | null
          preferred_language?: string | null
          stripe_customer_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      revenue_daily: {
        Row: {
          created_at: string | null
          date: string
          driver_breakdown: Json | null
          id: string
          payment_method_breakdown: Json | null
          ride_count: number | null
          total_revenue: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date: string
          driver_breakdown?: Json | null
          id?: string
          payment_method_breakdown?: Json | null
          ride_count?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          driver_breakdown?: Json | null
          id?: string
          payment_method_breakdown?: Json | null
          ride_count?: number | null
          total_revenue?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      revenue_syncs: {
        Row: {
          driver_id: string
          last_attempt_at: string | null
          last_error: string | null
          last_success_at: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          driver_id: string
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          source: string
        }
        Update: {
          driver_id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenue_syncs_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          message_type: string
          quick_message_key: string | null
          read_at: string | null
          ride_id: string
          sender_id: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          message_type?: string
          quick_message_key?: string | null
          read_at?: string | null
          ride_id: string
          sender_id: string
          sender_type: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          message_type?: string
          quick_message_key?: string | null
          read_at?: string | null
          ride_id?: string
          sender_id?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_messages_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_ratings: {
        Row: {
          created_at: string
          customer_id: string
          driver_id: string | null
          feedback: string | null
          id: string
          rating: number
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          driver_id?: string | null
          feedback?: string | null
          id?: string
          rating: number
          ride_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          driver_id?: string | null
          feedback?: string | null
          id?: string
          rating?: number
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_ratings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ride_ratings_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: true
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_track_points: {
        Row: {
          accuracy_m: number | null
          created_at: string
          id: string
          lat: number
          lng: number
          recorded_at: string
          ride_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          created_at?: string
          id?: string
          lat: number
          lng: number
          recorded_at: string
          ride_id: string
        }
        Update: {
          accuracy_m?: number | null
          created_at?: string
          id?: string
          lat?: number
          lng?: number
          recorded_at?: string
          ride_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_track_points_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      rides: {
        Row: {
          access_token: string | null
          actual_distance_km: number | null
          actual_end_lat: number | null
          actual_end_lng: number | null
          actual_start_lat: number | null
          actual_start_lng: number | null
          actual_waiting_minutes: number | null
          booking_mode: string | null
          business_account_id: string | null
          client_version: string | null
          completed_at: string | null
          created_at: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          distance_source: string | null
          driver_id: string | null
          dropoff_lat: number | null
          dropoff_lng: number | null
          dropoff_location: string
          estimated_distance_km: number | null
          estimated_duration_minutes: number | null
          flight_arrival_estimated: string | null
          flight_arrival_scheduled: string | null
          flight_delay_minutes: number | null
          flight_last_checked: string | null
          flight_number: string | null
          flight_status: string | null
          hourly_duration: number | null
          id: string
          notes: string | null
          payment_method:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status: string | null
          pickup_lat: number | null
          pickup_lng: number | null
          pickup_location: string
          pickup_time: string
          price: number | null
          ride_type: string
          silent_ride: boolean | null
          started_at: string | null
          status: Database["public"]["Enums"]["ride_status"]
          stops: Json | null
          stripe_payment_intent_id: string | null
          time_source: string | null
          travel_time_from_previous: number | null
          updated_at: string
          vehicle_id: string | null
          waiting_cost: number | null
          waiting_started_at: string | null
          wallet_amount_used: number | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          actual_distance_km?: number | null
          actual_end_lat?: number | null
          actual_end_lng?: number | null
          actual_start_lat?: number | null
          actual_start_lng?: number | null
          actual_waiting_minutes?: number | null
          booking_mode?: string | null
          business_account_id?: string | null
          client_version?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          distance_source?: string | null
          driver_id?: string | null
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          dropoff_location: string
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          flight_arrival_estimated?: string | null
          flight_arrival_scheduled?: string | null
          flight_delay_minutes?: number | null
          flight_last_checked?: string | null
          flight_number?: string | null
          flight_status?: string | null
          hourly_duration?: number | null
          id?: string
          notes?: string | null
          payment_method?:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status?: string | null
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_location: string
          pickup_time: string
          price?: number | null
          ride_type?: string
          silent_ride?: boolean | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          stops?: Json | null
          stripe_payment_intent_id?: string | null
          time_source?: string | null
          travel_time_from_previous?: number | null
          updated_at?: string
          vehicle_id?: string | null
          waiting_cost?: number | null
          waiting_started_at?: string | null
          wallet_amount_used?: number | null
        }
        Update: {
          access_token?: string | null
          actual_distance_km?: number | null
          actual_end_lat?: number | null
          actual_end_lng?: number | null
          actual_start_lat?: number | null
          actual_start_lng?: number | null
          actual_waiting_minutes?: number | null
          booking_mode?: string | null
          business_account_id?: string | null
          client_version?: string | null
          completed_at?: string | null
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          distance_source?: string | null
          driver_id?: string | null
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          dropoff_location?: string
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          flight_arrival_estimated?: string | null
          flight_arrival_scheduled?: string | null
          flight_delay_minutes?: number | null
          flight_last_checked?: string | null
          flight_number?: string | null
          flight_status?: string | null
          hourly_duration?: number | null
          id?: string
          notes?: string | null
          payment_method?:
            | Database["public"]["Enums"]["payment_method_type"]
            | null
          payment_status?: string | null
          pickup_lat?: number | null
          pickup_lng?: number | null
          pickup_location?: string
          pickup_time?: string
          price?: number | null
          ride_type?: string
          silent_ride?: boolean | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["ride_status"]
          stops?: Json | null
          stripe_payment_intent_id?: string | null
          time_source?: string | null
          travel_time_from_previous?: number | null
          updated_at?: string
          vehicle_id?: string | null
          waiting_cost?: number | null
          waiting_started_at?: string | null
          wallet_amount_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rides_business_account_id_fkey"
            columns: ["business_account_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rides_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rides_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          brand: string | null
          color: string | null
          created_at: string
          current_location: string | null
          home_base: string | null
          id: string
          image_url: string | null
          license_plate: string
          model: string
          seats: number
          status: Database["public"]["Enums"]["vehicle_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          color?: string | null
          created_at?: string
          current_location?: string | null
          home_base?: string | null
          id?: string
          image_url?: string | null
          license_plate: string
          model: string
          seats?: number
          status?: Database["public"]["Enums"]["vehicle_status"]
          updated_at?: string
        }
        Update: {
          brand?: string | null
          color?: string | null
          created_at?: string
          current_location?: string | null
          home_base?: string | null
          id?: string
          image_url?: string | null
          license_plate?: string
          model?: string
          seats?: number
          status?: Database["public"]["Enums"]["vehicle_status"]
          updated_at?: string
        }
        Relationships: []
      }
      wallet_balances: {
        Row: {
          balance: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          ride_id: string | null
          stripe_payment_intent_id: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          ride_id?: string | null
          stripe_payment_intent_id?: string | null
          type: Database["public"]["Enums"]["transaction_type"]
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          ride_id?: string | null
          stripe_payment_intent_id?: string | null
          type?: Database["public"]["Enums"]["transaction_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "rides"
            referencedColumns: ["id"]
          },
        ]
      }
      zone_pricing_tiers: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          max_distance_km: number | null
          min_distance_km: number
          minimum_fare: number | null
          positioning_fee: number | null
          requires_quote: boolean
          updated_at: string
          zone_name: string
          zone_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          max_distance_km?: number | null
          min_distance_km?: number
          minimum_fare?: number | null
          positioning_fee?: number | null
          requires_quote?: boolean
          updated_at?: string
          zone_name: string
          zone_number: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          max_distance_km?: number | null
          min_distance_km?: number
          minimum_fare?: number | null
          positioning_fee?: number | null
          requires_quote?: boolean
          updated_at?: string
          zone_name?: string
          zone_number?: number
        }
        Relationships: []
      }
    }
    Views: {
      pricing_config_public: {
        Row: {
          airport_surcharge: number | null
          base_price: number | null
          cancellation_fee: number | null
          free_waiting_minutes: number | null
          hourly_rate: number | null
          id: string | null
          is_active: boolean | null
          name: string | null
          night_surcharge_percent: number | null
          no_show_fee: number | null
          price_per_km: number | null
          price_per_minute: number | null
          waiting_price_per_minute: number | null
          weekend_surcharge_percent: number | null
        }
        ComputedFields: never
        Insert: {
          airport_surcharge?: number | null
          base_price?: number | null
          cancellation_fee?: number | null
          free_waiting_minutes?: number | null
          hourly_rate?: number | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          night_surcharge_percent?: number | null
          no_show_fee?: number | null
          price_per_km?: number | null
          price_per_minute?: number | null
          waiting_price_per_minute?: number | null
          weekend_surcharge_percent?: number | null
        }
        Update: {
          airport_surcharge?: number | null
          base_price?: number | null
          cancellation_fee?: number | null
          free_waiting_minutes?: number | null
          hourly_rate?: number | null
          id?: string | null
          is_active?: boolean | null
          name?: string | null
          night_surcharge_percent?: number | null
          no_show_fee?: number | null
          price_per_km?: number | null
          price_per_minute?: number | null
          waiting_price_per_minute?: number | null
          weekend_surcharge_percent?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      chiron_dispatch_kick: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      chiron_legacy_sender_enabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      chiron_retry_outbox: { Args: { p_outbox_id: string }; Returns: Json }
      claim_chiron_outbox: {
        Args: { p_limit: number }
        Returns: {
          attempts: number
          broncreatiedatum: string
          created_at: string
          deadline_at: string
          event_at: string | null
          event_type: string
          id: string
          last_error_code: string | null
          last_error_message: string | null
          last_http_status: number | null
          next_attempt_at: string
          payload: Json | null
          request_body: string | null
          ride_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "chiron_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      driver_balance_data: { Args: { p_driver_id: string }; Returns: Json }
      get_business_owner_id: { Args: { _user_id: string }; Returns: string }
      get_driver_balance: { Args: { p_driver_id: string }; Returns: Json }
      get_driver_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_driver_utilization: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          active_ride_hours: number
          date: string
          driver_id: string
          driver_name: string
          revenue_per_active_hour: number
          revenue_per_shift_hour: number
          ride_count: number
          shift_hours: number
          total_revenue: number
          utilization_percent: number
        }[]
      }
      get_my_balance: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_customer: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_driver: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_quarter_end: { Args: { p_date: string }; Returns: boolean }
      monthly_driver_cost_share: {
        Args: { p_month: string }
        Returns: {
          direct: number
          driver_id: string
          has_km_cost: boolean
          km_fallback: boolean
          km_share: number
          own_km: number
          shared_equal: number
          shared_km: number
        }[]
      }
      replace_monthly_costs: { Args: { p_rows: Json }; Returns: number }
      replace_tracker_revenue: {
        Args: { p_from: string; p_lines: Json }
        Returns: number
      }
      ride_gps_distance: { Args: { p_ride_id: string }; Returns: Json }
      ride_gps_distance_calc: {
        Args: { p_end_at: string; p_ride_id: string; p_started_at: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "driver" | "customer"
      discount_type: "percentage" | "fixed_amount"
      driver_status: "online" | "offline" | "on_ride" | "break"
      invoice_preference_type: "per_ride" | "monthly" | "weekly"
      invoice_status: "pending" | "paid" | "overdue"
      payment_method_type: "wallet" | "stripe" | "cash" | "invoice"
      ride_status:
        | "pending"
        | "accepted"
        | "in_progress"
        | "completed"
        | "cancelled"
      transaction_type: "topup" | "payment" | "refund"
      vehicle_status: "available" | "in_use" | "maintenance" | "offline"
    }
    CompositeTypes: {
      [_ in never]: never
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
  public: {
    Enums: {
      app_role: ["admin", "driver", "customer"],
      discount_type: ["percentage", "fixed_amount"],
      driver_status: ["online", "offline", "on_ride", "break"],
      invoice_preference_type: ["per_ride", "monthly", "weekly"],
      invoice_status: ["pending", "paid", "overdue"],
      payment_method_type: ["wallet", "stripe", "cash", "invoice"],
      ride_status: [
        "pending",
        "accepted",
        "in_progress",
        "completed",
        "cancelled",
      ],
      transaction_type: ["topup", "payment", "refund"],
      vehicle_status: ["available", "in_use", "maintenance", "offline"],
    },
  },
} as const
