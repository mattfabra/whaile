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
    PostgrestVersion: "12.2.12"
  }
  public: {
    Tables: {
      ai_usage_daily: {
        Row: {
          audio_seconds: number
          chat_messages: number
          created_at: string
          id: string
          updated_at: string
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_seconds?: number
          chat_messages?: number
          created_at?: string
          id?: string
          updated_at?: string
          usage_date?: string
          user_id: string
        }
        Update: {
          audio_seconds?: number
          chat_messages?: number
          created_at?: string
          id?: string
          updated_at?: string
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      alfred_preferences: {
        Row: {
          created_at: string
          id: string
          market_alerts_enabled: boolean
          market_alerts_threshold: number
          morning_call_enabled: boolean
          morning_call_hour: number
          morning_call_minute: number
          telegram_daily_summary: boolean
          telegram_enabled: boolean
          telegram_morning_call: boolean
          telegram_price_alerts: boolean
          telegram_weekly_report: boolean
          tokens_of_interest: string[]
          updated_at: string
          user_id: string
          weekly_report_day: number
          weekly_report_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          market_alerts_enabled?: boolean
          market_alerts_threshold?: number
          morning_call_enabled?: boolean
          morning_call_hour?: number
          morning_call_minute?: number
          telegram_daily_summary?: boolean
          telegram_enabled?: boolean
          telegram_morning_call?: boolean
          telegram_price_alerts?: boolean
          telegram_weekly_report?: boolean
          tokens_of_interest?: string[]
          updated_at?: string
          user_id: string
          weekly_report_day?: number
          weekly_report_enabled?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          market_alerts_enabled?: boolean
          market_alerts_threshold?: number
          morning_call_enabled?: boolean
          morning_call_hour?: number
          morning_call_minute?: number
          telegram_daily_summary?: boolean
          telegram_enabled?: boolean
          telegram_morning_call?: boolean
          telegram_price_alerts?: boolean
          telegram_weekly_report?: boolean
          tokens_of_interest?: string[]
          updated_at?: string
          user_id?: string
          weekly_report_day?: number
          weekly_report_enabled?: boolean
        }
        Relationships: []
      }
      alfred_snapshots: {
        Row: {
          created_at: string
          id: string
          snapshot: NonNullable<Json>
          source: string
          updated_at: string
          user_id: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          snapshot: NonNullable<Json>
          source?: string
          updated_at?: string
          user_id: string
          wallet_address: string
        }
        Update: {
          created_at?: string
          id?: string
          snapshot?: NonNullable<Json>
          source?: string
          updated_at?: string
          user_id?: string
          wallet_address?: string
        }
        Relationships: []
      }
      analytics: {
        Row: {
          created_at: string | null
          currency: string | null
          event_data: Json | null
          event_name: string
          id: string
          ip_address: unknown
          session_id: string | null
          user_agent: string | null
          user_id: string | null
          value: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          currency?: string | null
          event_data?: Json | null
          event_name: string
          id?: string
          ip_address?: unknown
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          value?: number | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          event_data?: Json | null
          event_name?: string
          id?: string
          ip_address?: unknown
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
          value?: number | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          created_at: string
          event_type: string
          id: string
          ip_address: string | null
          metadata: NonNullable<Json>
          severity: string
          source: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          severity?: string
          source?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          severity?: string
          source?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      auth_nonces: {
        Row: {
          consumed: boolean
          created_at: string
          expires_at: string
          nonce: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          consumed?: boolean
          created_at?: string
          expires_at?: string
          nonce: string
          user_id?: string | null
        }
        Update: {
          consumed?: boolean
          created_at?: string
          expires_at?: string
          nonce?: string
          user_id?: string | null
        }
        Relationships: []
      }
      banker_proactive_sends: {
        Row: {
          id: string
          kind: string
          message_preview: string | null
          phone: string | null
          sent_at: string
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kind: string
          message_preview?: string | null
          phone?: string | null
          sent_at?: string
          topic: string
          user_id: string
        }
        Update: {
          id?: string
          kind?: string
          message_preview?: string | null
          phone?: string | null
          sent_at?: string
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      borrow_positions: {
        Row: {
          borrowed_amount: number
          borrowed_token: string
          collateral_amount: number
          collateral_token: string
          created_at: string
          id: string
          interest_rate: number
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          borrowed_amount?: number
          borrowed_token: string
          collateral_amount?: number
          collateral_token: string
          created_at?: string
          id?: string
          interest_rate?: number
          wallet_address: string
        }
        Update: {
          borrowed_amount?: number
          borrowed_token?: string
          collateral_amount?: number
          collateral_token?: string
          created_at?: string
          id?: string
          interest_rate?: number
          wallet_address?: string
        }
        Relationships: []
      }
      compliance_reports: {
        Row: {
          checks: NonNullable<Json>
          compliance_score: number
          created_at: string
          generated_at: string
          id: string
          overall_status: string
          recommendations: NonNullable<Json>
          regulatory_requirements: NonNullable<Json>
          report_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checks: NonNullable<Json>
          compliance_score: number
          created_at?: string
          generated_at: string
          id?: string
          overall_status: string
          recommendations: NonNullable<Json>
          regulatory_requirements: NonNullable<Json>
          report_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          checks?: NonNullable<Json>
          compliance_score?: number
          created_at?: string
          generated_at?: string
          id?: string
          overall_status?: string
          recommendations?: NonNullable<Json>
          regulatory_requirements?: NonNullable<Json>
          report_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conditional_orders: {
        Row: {
          amount: number | null
          amount_type: string | null
          created_at: string
          from_token: string | null
          id: string
          status: string
          telegram_notified: boolean
          to_token: string | null
          trigger_price: number
          trigger_token: string
          type: string
          updated_at: string
          user_id: string | null
          wallet_address: string
          whatsapp_notified: boolean
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          amount_type?: string | null
          created_at?: string
          from_token?: string | null
          id?: string
          status?: string
          telegram_notified?: boolean
          to_token?: string | null
          trigger_price: number
          trigger_token: string
          type?: string
          updated_at?: string
          user_id?: string | null
          wallet_address: string
          whatsapp_notified?: boolean
        }
        Update: {
          amount?: number | null
          amount_type?: string | null
          created_at?: string
          from_token?: string | null
          id?: string
          status?: string
          telegram_notified?: boolean
          to_token?: string | null
          trigger_price?: number
          trigger_token?: string
          type?: string
          updated_at?: string
          user_id?: string | null
          wallet_address?: string
          whatsapp_notified?: boolean
        }
        Relationships: []
      }
      conversation_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          metadata: Json | null
          provider_message_id: string | null
          role: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          metadata?: Json | null
          provider_message_id?: string | null
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          provider_message_id?: string | null
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "conversation_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_sessions: {
        Row: {
          channel: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
          wallet_address?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      exchange_connections: {
        Row: {
          created_at: string
          credentials_ciphertext: string
          id: string
          provider: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credentials_ciphertext: string
          id?: string
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credentials_ciphertext?: string
          id?: string
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exchange_trade_reviews: {
        Row: {
          connection_id: string
          created_at: string
          expires_at: string
          id: string
          preview: NonNullable<Json>
          product: string
          provider: string
          provider_order_id: string | null
          quote_amount: string
          quote_currency: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connection_id: string
          created_at?: string
          expires_at?: string
          id?: string
          preview: NonNullable<Json>
          product: string
          provider: string
          provider_order_id?: string | null
          quote_amount: string
          quote_currency: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          preview?: NonNullable<Json>
          product?: string
          provider?: string
          provider_order_id?: string | null
          quote_amount?: string
          quote_currency?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_trade_reviews_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "exchange_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      farming_deposits: {
        Row: {
          amount_brl: number | null
          amount_token_a: number
          amount_token_b: number
          auto_compound: boolean
          created_at: string
          id: string
          last_compound_at: string | null
          pending_compound: boolean
          pool: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          amount_brl?: number | null
          amount_token_a?: number
          amount_token_b?: number
          auto_compound?: boolean
          created_at?: string
          id?: string
          last_compound_at?: string | null
          pending_compound?: boolean
          pool: string
          wallet_address: string
        }
        Update: {
          amount_brl?: number | null
          amount_token_a?: number
          amount_token_b?: number
          auto_compound?: boolean
          created_at?: string
          id?: string
          last_compound_at?: string | null
          pending_compound?: boolean
          pool?: string
          wallet_address?: string
        }
        Relationships: []
      }
      governance_delegations: {
        Row: {
          created_at: string
          delegate_id: string
          delegator_id: string
          id: string
          updated_at: string
          voting_power: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delegate_id: string
          delegator_id: string
          id?: string
          updated_at?: string
          voting_power?: number
        }
        Update: {
          created_at?: string
          delegate_id?: string
          delegator_id?: string
          id?: string
          updated_at?: string
          voting_power?: number
        }
        Relationships: []
      }
      governance_proposals: {
        Row: {
          actions: Json | null
          against_votes: number | null
          created_at: string
          description: string
          end_block: number
          executed_at: string | null
          execution_delay: number | null
          execution_eta: string | null
          for_votes: number | null
          id: string
          proposer_id: string
          start_block: number
          status: string
          title: string
          total_votes: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: Json | null
          against_votes?: number | null
          created_at?: string
          description: string
          end_block?: number
          executed_at?: string | null
          execution_delay?: number | null
          execution_eta?: string | null
          for_votes?: number | null
          id?: string
          proposer_id: string
          start_block?: number
          status?: string
          title: string
          total_votes?: number | null
          updated_at?: string
        }
        Update: {
          actions?: Json | null
          against_votes?: number | null
          created_at?: string
          description?: string
          end_block?: number
          executed_at?: string | null
          execution_delay?: number | null
          execution_eta?: string | null
          for_votes?: number | null
          id?: string
          proposer_id?: string
          start_block?: number
          status?: string
          title?: string
          total_votes?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      governance_votes: {
        Row: {
          created_at: string
          id: string
          proposal_id: string
          reason: string | null
          support: boolean
          voter_id: string
          voting_power: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proposal_id: string
          reason?: string | null
          support: boolean
          voter_id: string
          voting_power?: number
        }
        Update: {
          created_at?: string
          id?: string
          proposal_id?: string
          reason?: string | null
          support?: boolean
          voter_id?: string
          voting_power?: number
        }
        Relationships: [
          {
            foreignKeyName: "governance_votes_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "governance_proposals"
            referencedColumns: ["id"]
          },
        ]
      }
      liquidity_mining_rewards: {
        Row: {
          apy: number | null
          boost_multiplier: number | null
          claimed: boolean
          claimed_at: string | null
          created_at: string | null
          id: string
          period_end: string
          period_start: string
          pool_id: string | null
          position_id: string | null
          reward_amount: number
          reward_token: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          apy?: number | null
          boost_multiplier?: number | null
          claimed?: boolean
          claimed_at?: string | null
          created_at?: string | null
          id?: string
          period_end: string
          period_start: string
          pool_id?: string | null
          position_id?: string | null
          reward_amount?: number
          reward_token?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          apy?: number | null
          boost_multiplier?: number | null
          claimed?: boolean
          claimed_at?: string | null
          created_at?: string | null
          id?: string
          period_end?: string
          period_start?: string
          pool_id?: string | null
          position_id?: string | null
          reward_amount?: number
          reward_token?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "liquidity_mining_rewards_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "pools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liquidity_mining_rewards_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string | null
          email: string | null
          failure_reason: string | null
          id: string
          ip_address: unknown
          success: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: unknown
          success?: boolean | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          failure_reason?: string | null
          id?: string
          ip_address?: unknown
          success?: boolean | null
        }
        Relationships: []
      }
      market_alert_state: {
        Row: {
          id: string
          last_alert_at: string | null
          last_alert_direction: string | null
          reference_at: string
          reference_price: number
          token_symbol: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          last_alert_at?: string | null
          last_alert_direction?: string | null
          reference_at?: string
          reference_price: number
          token_symbol: string
          updated_at?: string
        }
        Update: {
          id?: string
          last_alert_at?: string | null
          last_alert_direction?: string | null
          reference_at?: string
          reference_price?: number
          token_symbol?: string
          updated_at?: string
        }
        Relationships: []
      }
      market_news_alerts: {
        Row: {
          created_at: string
          id: string
          news_key: string
          sent_count: number
          source: string | null
          title: string
          token_symbol: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          news_key: string
          sent_count?: number
          source?: string | null
          title: string
          token_symbol: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          news_key?: string
          sent_count?: number
          source?: string | null
          title?: string
          token_symbol?: string
          url?: string | null
        }
        Relationships: []
      }
      mining_boosts: {
        Row: {
          boost_type: string
          created_at: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          metadata: Json | null
          multiplier: number
          start_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          boost_type: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          metadata?: Json | null
          multiplier?: number
          start_date?: string
          user_id: string
        }
        Update: {
          boost_type?: string
          created_at?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          metadata?: Json | null
          multiplier?: number
          start_date?: string
          user_id?: string
        }
        Relationships: []
      }
      monitoring_alerts: {
        Row: {
          alert_category: string
          alert_type: string
          created_at: string | null
          id: string
          message: string
          metadata: Json | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alert_category: string
          alert_type: string
          created_at?: string | null
          id?: string
          message: string
          metadata?: Json | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          alert_category?: string
          alert_type?: string
          created_at?: string | null
          id?: string
          message?: string
          metadata?: Json | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      monitoring_metrics: {
        Row: {
          created_at: string | null
          id: string
          metadata: Json | null
          metric_name: string
          metric_type: string
          metric_value: number
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          metadata?: Json | null
          metric_name: string
          metric_type: string
          metric_value: number
          timestamp?: string
        }
        Update: {
          created_at?: string | null
          id?: string
          metadata?: Json | null
          metric_name?: string
          metric_type?: string
          metric_value?: number
          timestamp?: string
        }
        Relationships: []
      }
      news_cache: {
        Row: {
          articles: NonNullable<Json>
          cache_key: string
          expires_at: string
          fetched_at: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          articles?: NonNullable<Json>
          cache_key: string
          expires_at: string
          fetched_at?: string
          source?: string | null
        }
        Update: {
          articles?: NonNullable<Json>
          cache_key?: string
          expires_at?: string
          fetched_at?: string
          source?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          created_at: string | null
          id: string
          is_important: boolean | null
          is_read: boolean | null
          message: string
          metadata: Json | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          created_at?: string | null
          id?: string
          is_important?: boolean | null
          is_read?: boolean | null
          message: string
          metadata?: Json | null
          notification_type: Database["public"]["Enums"]["notification_type"]
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string | null
          id?: string
          is_important?: boolean | null
          is_read?: boolean | null
          message?: string
          metadata?: Json | null
          notification_type?: Database["public"]["Enums"]["notification_type"]
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_operations: {
        Row: {
          confirmation_token_hash: string | null
          created_at: string
          expires_at: string
          id: string
          operation_data: NonNullable<Json>
          operation_type: string
          status: string
          updated_at: string
          user_id: string | null
          wallet_address: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          confirmation_token_hash?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          operation_data?: NonNullable<Json>
          operation_type: string
          status?: string
          updated_at?: string
          user_id?: string | null
          wallet_address: string
          whatsapp_number: string
        }
        Update: {
          confirmation_token_hash?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          operation_data?: NonNullable<Json>
          operation_type?: string
          status?: string
          updated_at?: string
          user_id?: string | null
          wallet_address?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      pool_audit_log: {
        Row: {
          action: string
          changed_by: string | null
          created_at: string
          id: string
          ip_address: unknown
          new_values: Json | null
          old_values: Json | null
          pool_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by?: string | null
          created_at?: string
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          pool_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          pool_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pool_audit_log_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "pools"
            referencedColumns: ["id"]
          },
        ]
      }
      pools: {
        Row: {
          apy: number | null
          created_at: string | null
          fee_rate: number | null
          fees_24h: number | null
          id: string
          is_active: boolean | null
          is_verified: boolean | null
          name: string
          pool_address: string | null
          pool_type: Database["public"]["Enums"]["pool_type"]
          reserve0: number | null
          reserve1: number | null
          token0_address: string
          token0_symbol: string
          token1_address: string | null
          token1_symbol: string | null
          total_value_locked: number | null
          updated_at: string | null
          volume_24h: number | null
        }
        ComputedFields: never
        Insert: {
          apy?: number | null
          created_at?: string | null
          fee_rate?: number | null
          fees_24h?: number | null
          id?: string
          is_active?: boolean | null
          is_verified?: boolean | null
          name: string
          pool_address?: string | null
          pool_type: Database["public"]["Enums"]["pool_type"]
          reserve0?: number | null
          reserve1?: number | null
          token0_address: string
          token0_symbol: string
          token1_address?: string | null
          token1_symbol?: string | null
          total_value_locked?: number | null
          updated_at?: string | null
          volume_24h?: number | null
        }
        Update: {
          apy?: number | null
          created_at?: string | null
          fee_rate?: number | null
          fees_24h?: number | null
          id?: string
          is_active?: boolean | null
          is_verified?: boolean | null
          name?: string
          pool_address?: string | null
          pool_type?: Database["public"]["Enums"]["pool_type"]
          reserve0?: number | null
          reserve1?: number | null
          token0_address?: string
          token0_symbol?: string
          token1_address?: string | null
          token1_symbol?: string | null
          total_value_locked?: number | null
          updated_at?: string | null
          volume_24h?: number | null
        }
        Relationships: []
      }
      portfolio_value_snapshots: {
        Row: {
          created_at: string
          id: string
          snapshot_date: string
          total_value_brl: number
          total_value_usd: number
          updated_at: string
          user_id: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          snapshot_date?: string
          total_value_brl?: number
          total_value_usd?: number
          updated_at?: string
          user_id: string
          wallet_address: string
        }
        Update: {
          created_at?: string
          id?: string
          snapshot_date?: string
          total_value_brl?: number
          total_value_usd?: number
          updated_at?: string
          user_id?: string
          wallet_address?: string
        }
        Relationships: []
      }
      positions: {
        Row: {
          amount: number
          apy: number | null
          asset_symbol: string
          closed_at: string | null
          collateral_amount: number | null
          collateral_asset: string | null
          coverage_amount: number | null
          created_at: string | null
          current_value: number | null
          earned_rewards: number | null
          expiry_date: string | null
          health_factor: number | null
          id: string
          initial_value: number
          is_active: boolean | null
          liquidation_threshold: number | null
          opened_at: string | null
          pending_rewards: number | null
          pool_id: string | null
          position_type: Database["public"]["Enums"]["position_type"]
          premium_paid: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          apy?: number | null
          asset_symbol: string
          closed_at?: string | null
          collateral_amount?: number | null
          collateral_asset?: string | null
          coverage_amount?: number | null
          created_at?: string | null
          current_value?: number | null
          earned_rewards?: number | null
          expiry_date?: string | null
          health_factor?: number | null
          id?: string
          initial_value: number
          is_active?: boolean | null
          liquidation_threshold?: number | null
          opened_at?: string | null
          pending_rewards?: number | null
          pool_id?: string | null
          position_type: Database["public"]["Enums"]["position_type"]
          premium_paid?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          apy?: number | null
          asset_symbol?: string
          closed_at?: string | null
          collateral_amount?: number | null
          collateral_asset?: string | null
          coverage_amount?: number | null
          created_at?: string | null
          current_value?: number | null
          earned_rewards?: number | null
          expiry_date?: string | null
          health_factor?: number | null
          id?: string
          initial_value?: number
          is_active?: boolean | null
          liquidation_threshold?: number | null
          opened_at?: string | null
          pending_rewards?: number | null
          pool_id?: string | null
          position_type?: Database["public"]["Enums"]["position_type"]
          premium_paid?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "positions_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "pools"
            referencedColumns: ["id"]
          },
        ]
      }
      price_alerts: {
        Row: {
          channel: string
          created_at: string
          currency: string
          direction: string
          id: string
          status: string
          target_price: number
          token_symbol: string
          triggered_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          currency?: string
          direction: string
          id?: string
          status?: string
          target_price: number
          token_symbol: string
          triggered_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          currency?: string
          direction?: string
          id?: string
          status?: string
          target_price?: number
          token_symbol?: string
          triggered_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      price_history: {
        Row: {
          asset_symbol: string
          id: string
          market_cap: number | null
          price: number
          timestamp: string | null
          volume_24h: number | null
        }
        ComputedFields: never
        Insert: {
          asset_symbol: string
          id?: string
          market_cap?: number | null
          price: number
          timestamp?: string | null
          volume_24h?: number | null
        }
        Update: {
          asset_symbol?: string
          id?: string
          market_cap?: number | null
          price?: number
          timestamp?: string | null
          volume_24h?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          auth_method: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          display_name: string | null
          email: string | null
          email_verified: boolean | null
          financial_agent_enabled: boolean
          financial_agent_enabled_at: string | null
          id: string
          is_active: boolean | null
          last_wallet_connection: string | null
          preferences: Json | null
          preferred_language: string
          privacy_accepted_at: string | null
          telegram_chat_id: number | null
          telegram_username: string | null
          terms_accepted_at: string | null
          terms_version: string | null
          trusted_devices: Json | null
          two_factor_enabled: boolean | null
          updated_at: string | null
          user_id: string
          username: string | null
          wallet_address: string | null
          wallet_verified: boolean | null
          whatsapp_messages_consent_at: string | null
          whatsapp_messages_opted_out_at: string | null
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          auth_method?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          email_verified?: boolean | null
          financial_agent_enabled?: boolean
          financial_agent_enabled_at?: string | null
          id?: string
          is_active?: boolean | null
          last_wallet_connection?: string | null
          preferences?: Json | null
          preferred_language?: string
          privacy_accepted_at?: string | null
          telegram_chat_id?: number | null
          telegram_username?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          trusted_devices?: Json | null
          two_factor_enabled?: boolean | null
          updated_at?: string | null
          user_id: string
          username?: string | null
          wallet_address?: string | null
          wallet_verified?: boolean | null
          whatsapp_messages_consent_at?: string | null
          whatsapp_messages_opted_out_at?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          auth_method?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          email_verified?: boolean | null
          financial_agent_enabled?: boolean
          financial_agent_enabled_at?: string | null
          id?: string
          is_active?: boolean | null
          last_wallet_connection?: string | null
          preferences?: Json | null
          preferred_language?: string
          privacy_accepted_at?: string | null
          telegram_chat_id?: number | null
          telegram_username?: string | null
          terms_accepted_at?: string | null
          terms_version?: string | null
          trusted_devices?: Json | null
          two_factor_enabled?: boolean | null
          updated_at?: string | null
          user_id?: string
          username?: string | null
          wallet_address?: string | null
          wallet_verified?: boolean | null
          whatsapp_messages_consent_at?: string | null
          whatsapp_messages_opted_out_at?: string | null
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      reward_distribution_history: {
        Row: {
          distribution_timestamp: string
          id: string
          metadata: Json | null
          period_end: string
          period_start: string
          pool_id: string | null
          total_recipients: number
          total_rewards_distributed: number
        }
        ComputedFields: never
        Insert: {
          distribution_timestamp?: string
          id?: string
          metadata?: Json | null
          period_end: string
          period_start: string
          pool_id?: string | null
          total_recipients: number
          total_rewards_distributed: number
        }
        Update: {
          distribution_timestamp?: string
          id?: string
          metadata?: Json | null
          period_end?: string
          period_start?: string
          pool_id?: string | null
          total_recipients?: number
          total_rewards_distributed?: number
        }
        Relationships: [
          {
            foreignKeyName: "reward_distribution_history_pool_id_fkey"
            columns: ["pool_id"]
            isOneToOne: false
            referencedRelation: "pools"
            referencedColumns: ["id"]
          },
        ]
      }
      rwa_investments: {
        Row: {
          amount_brl: number | null
          amount_usdc: number
          amount_usdy: number
          asset: string
          created_at: string
          id: string
          tx_hash: string | null
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          amount_brl?: number | null
          amount_usdc: number
          amount_usdy: number
          asset?: string
          created_at?: string
          id?: string
          tx_hash?: string | null
          wallet_address: string
        }
        Update: {
          amount_brl?: number | null
          amount_usdc?: number
          amount_usdy?: number
          asset?: string
          created_at?: string
          id?: string
          tx_hash?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      scheduled_investments: {
        Row: {
          amount_brl: number
          channel: string
          created_at: string
          day_of_month: number | null
          day_of_week: number | null
          frequency: string
          id: string
          label: string | null
          last_run_at: string | null
          next_run_at: string
          operation_data: NonNullable<Json>
          product: string
          status: string
          updated_at: string
          user_id: string
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          amount_brl: number
          channel?: string
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          frequency?: string
          id?: string
          label?: string | null
          last_run_at?: string | null
          next_run_at: string
          operation_data?: NonNullable<Json>
          product: string
          status?: string
          updated_at?: string
          user_id: string
          wallet_address?: string | null
        }
        Update: {
          amount_brl?: number
          channel?: string
          created_at?: string
          day_of_month?: number | null
          day_of_week?: number | null
          frequency?: string
          id?: string
          label?: string | null
          last_run_at?: string | null
          next_run_at?: string
          operation_data?: NonNullable<Json>
          product?: string
          status?: string
          updated_at?: string
          user_id?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      security_scans: {
        Row: {
          completed_at: string
          created_at: string
          critical_count: number
          duration_ms: number
          high_count: number
          id: string
          info_count: number
          low_count: number
          medium_count: number
          scan_data: Json | null
          scan_id: string
          security_score: number
          started_at: string
          updated_at: string
          user_id: string
          vulnerabilities_found: number
        }
        ComputedFields: never
        Insert: {
          completed_at: string
          created_at?: string
          critical_count?: number
          duration_ms: number
          high_count?: number
          id?: string
          info_count?: number
          low_count?: number
          medium_count?: number
          scan_data?: Json | null
          scan_id: string
          security_score: number
          started_at: string
          updated_at?: string
          user_id: string
          vulnerabilities_found?: number
        }
        Update: {
          completed_at?: string
          created_at?: string
          critical_count?: number
          duration_ms?: number
          high_count?: number
          id?: string
          info_count?: number
          low_count?: number
          medium_count?: number
          scan_data?: Json | null
          scan_id?: string
          security_score?: number
          started_at?: string
          updated_at?: string
          user_id?: string
          vulnerabilities_found?: number
        }
        Relationships: []
      }
      security_sessions: {
        Row: {
          created_at: string | null
          device_info: Json | null
          expires_at: string | null
          id: string
          ip_address: unknown
          is_trusted: boolean | null
          last_activity: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          is_trusted?: boolean | null
          last_activity?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          is_trusted?: boolean | null
          last_activity?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      staking_deposits: {
        Row: {
          amount_brl: number | null
          amount_sol: number
          created_at: string
          exchange_rate: number
          id: string
          type: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          amount_brl?: number | null
          amount_sol: number
          created_at?: string
          exchange_rate: number
          id?: string
          type: string
          wallet_address: string
        }
        Update: {
          amount_brl?: number | null
          amount_sol?: number
          created_at?: string
          exchange_rate?: number
          id?: string
          type?: string
          wallet_address?: string
        }
        Relationships: []
      }
      staking_positions: {
        Row: {
          first_deposit_at: string
          id: string
          last_updated_at: string
          source: string
          total_deposited_sol: number
          type: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          first_deposit_at?: string
          id?: string
          last_updated_at?: string
          source?: string
          total_deposited_sol?: number
          type: string
          wallet_address: string
        }
        Update: {
          first_deposit_at?: string
          id?: string
          last_updated_at?: string
          source?: string
          total_deposited_sol?: number
          type?: string
          wallet_address?: string
        }
        Relationships: []
      }
      suspicious_activities: {
        Row: {
          activity_type: string
          created_at: string | null
          details: Json | null
          id: string
          ip_address: unknown
          resolved: boolean | null
          resolved_at: string | null
          severity: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown
          resolved?: boolean | null
          resolved_at?: string | null
          severity?: string | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: unknown
          resolved?: boolean | null
          resolved_at?: string | null
          severity?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      telegram_connections: {
        Row: {
          connected_at: string
          created_at: string
          id: string
          is_active: boolean
          telegram_chat_id: number
          telegram_first_name: string | null
          telegram_username: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connected_at?: string
          created_at?: string
          id?: string
          is_active?: boolean
          telegram_chat_id: number
          telegram_first_name?: string | null
          telegram_username?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          connected_at?: string
          created_at?: string
          id?: string
          is_active?: boolean
          telegram_chat_id?: number
          telegram_first_name?: string | null
          telegram_username?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_pairing_codes: {
        Row: {
          code: string
          consumed: boolean
          created_at: string
          expires_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          consumed?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          user_id: string
        }
        Update: {
          code?: string
          consumed?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          block_number: number | null
          block_timestamp: string | null
          chain_id: number | null
          created_at: string | null
          from_amount: number | null
          from_asset: string | null
          gas_fee: number | null
          id: string
          metadata: Json | null
          price: number | null
          protocol_fee: number | null
          slippage: number | null
          status: Database["public"]["Enums"]["transaction_status"] | null
          to_amount: number | null
          to_asset: string | null
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          tx_hash: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          block_number?: number | null
          block_timestamp?: string | null
          chain_id?: number | null
          created_at?: string | null
          from_amount?: number | null
          from_asset?: string | null
          gas_fee?: number | null
          id?: string
          metadata?: Json | null
          price?: number | null
          protocol_fee?: number | null
          slippage?: number | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          to_amount?: number | null
          to_asset?: string | null
          transaction_type: Database["public"]["Enums"]["transaction_type"]
          tx_hash?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          block_number?: number | null
          block_timestamp?: string | null
          chain_id?: number | null
          created_at?: string | null
          from_amount?: number | null
          from_asset?: string | null
          gas_fee?: number | null
          id?: string
          metadata?: Json | null
          price?: number | null
          protocol_fee?: number | null
          slippage?: number | null
          status?: Database["public"]["Enums"]["transaction_status"] | null
          to_amount?: number | null
          to_asset?: string | null
          transaction_type?: Database["public"]["Enums"]["transaction_type"]
          tx_hash?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_2fa_secrets: {
        Row: {
          backup_codes: string[] | null
          created_at: string
          two_factor_secret: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backup_codes?: string[] | null
          created_at?: string
          two_factor_secret?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string
          two_factor_secret?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_wallets: {
        Row: {
          created_at: string
          id: string
          source: string
          user_id: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          source?: string
          user_id: string
          wallet_address: string
        }
        Update: {
          created_at?: string
          id?: string
          source?: string
          user_id?: string
          wallet_address?: string
        }
        Relationships: []
      }
      wallet_position_basis: {
        Row: {
          asset_key: string
          created_at: string
          first_seen_at: string | null
          id: string
          invested_brl: number | null
          started_at: string | null
          updated_at: string
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          asset_key: string
          created_at?: string
          first_seen_at?: string | null
          id?: string
          invested_brl?: number | null
          started_at?: string | null
          updated_at?: string
          wallet_address: string
        }
        Update: {
          asset_key?: string
          created_at?: string
          first_seen_at?: string | null
          id?: string
          invested_brl?: number | null
          started_at?: string | null
          updated_at?: string
          wallet_address?: string
        }
        Relationships: []
      }
      whaile_fees: {
        Row: {
          created_at: string
          feature: string
          fee_amount: number
          fee_amount_brl: number | null
          fee_token: string
          id: string
          tx_hash: string | null
          wallet_address: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feature: string
          fee_amount?: number
          fee_amount_brl?: number | null
          fee_token: string
          id?: string
          tx_hash?: string | null
          wallet_address: string
        }
        Update: {
          created_at?: string
          feature?: string
          fee_amount?: number
          fee_amount_brl?: number | null
          fee_token?: string
          id?: string
          tx_hash?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          phone: string
          sent_at: string
          status: string
          type: string
          user_id: string | null
          wallet_address: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          phone: string
          sent_at?: string
          status?: string
          type?: string
          user_id?: string | null
          wallet_address?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          phone?: string
          sent_at?: string
          status?: string
          type?: string
          user_id?: string | null
          wallet_address?: string | null
        }
        Relationships: []
      }
      whatsapp_onboarding_sessions: {
        Row: {
          created_at: string
          display_name: string | null
          expires_at: string
          id: string
          phone: string
          status: string
          step: string
          token: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          expires_at?: string
          id?: string
          phone: string
          status?: string
          step?: string
          token: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string | null
          expires_at?: string
          id?: string
          phone?: string
          status?: string
          step?: string
          token?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_set_wallet: {
        Args: {
          p_last_conn?: string
          p_user_id: string
          p_verified: boolean
          p_wallet: string
        }
        Returns: undefined
      }
      apply_time_lock_boost: {
        Args: { p_lock_days: number; p_user_id: string }
        Returns: number
      }
      bump_ai_usage: {
        Args: {
          p_audio_seconds?: number
          p_messages?: number
          p_user_id: string
        }
        Returns: number
      }
      calculate_mining_rewards: {
        Args: {
          p_duration_days: number
          p_position_id: string
          p_user_id: string
        }
        Returns: number
      }
      calculate_swap_output: {
        Args: { p_amount_in: number; p_pool_id: string; p_token_in: string }
        Returns: {
          amount_out: number
          fee: number
          price_impact: number
        }[]
      }
      calculate_user_portfolio_value: {
        Args: { p_user_id: string }
        Returns: number
      }
      claim_identity: {
        Args: { _email: string; _wallet: string }
        Returns: {
          avatar_url: string
          display_name: string
          preferences: Json
          username: string
          whatsapp_number: string
        }[]
      }
      claim_mining_rewards: {
        Args: { p_reward_ids: string[] }
        Returns: number
      }
      claim_whatsapp_number: { Args: { _phone: string }; Returns: string }
      cleanup_old_login_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_monitoring_metrics: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consume_auth_nonce: { Args: { p_nonce: string }; Returns: boolean }
      disconnect_whatsapp: { Args: Record<PropertyKey, never>; Returns: string }
      execute_governance_proposal: {
        Args: { p_proposal_id: string }
        Returns: boolean
      }
      generate_auth_nonce: { Args: { p_user_id?: string }; Returns: string }
      get_current_user_id: { Args: Record<PropertyKey, never>; Returns: string }
      get_pool_by_tokens: {
        Args: { p_token0: string; p_token1: string }
        Returns: {
          apy: number
          fee_rate: number
          id: string
          name: string
          pool_type: Database["public"]["Enums"]["pool_type"]
          reserve0: number
          reserve1: number
          token0_address: string
          token0_symbol: string
          token1_address: string
          token1_symbol: string
          total_value_locked: number
          volume_24h: number
        }[]
      }
      get_public_profile_by_wallet: {
        Args: { p_wallet_address: string }
        Returns: {
          avatar_url: string
          display_name: string
          user_id: string
          wallet_address: string
        }[]
      }
      get_public_profiles_by_users: {
        Args: { p_user_ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          user_id: string
          wallet_address: string
        }[]
      }
      get_recent_transactions: {
        Args: { p_limit?: number; p_user_id: string }
        Returns: {
          created_at: string
          from_amount: number
          from_asset: string
          id: string
          status: Database["public"]["Enums"]["transaction_status"]
          to_amount: number
          to_asset: string
          transaction_type: Database["public"]["Enums"]["transaction_type"]
        }[]
      }
      get_user_voting_power: { Args: { p_user_id: string }; Returns: number }
      is_owner_wallet: { Args: { p_wallet: string }; Returns: boolean }
      link_active_wallet: {
        Args: { _source?: string; _wallet: string }
        Returns: boolean
      }
      owns_wallet: { Args: { _wallet: string }; Returns: boolean }
      verify_wallet_ownership: {
        Args: {
          p_message: string
          p_signature: string
          p_wallet_address: string
        }
        Returns: boolean
      }
      wallet_is_registered: { Args: { p_wallet: string }; Returns: boolean }
    }
    Enums: {
      notification_type:
        | "transaction"
        | "position_update"
        | "price_alert"
        | "liquidation_warning"
        | "governance"
        | "system"
      pool_type: "swap" | "lending" | "staking" | "insurance"
      position_type:
        | "lending"
        | "borrowing"
        | "staking"
        | "liquidity"
        | "insurance"
      transaction_status: "pending" | "confirmed" | "failed" | "cancelled"
      transaction_type:
        | "swap"
        | "buy"
        | "sell"
        | "deposit"
        | "withdraw"
        | "stake"
        | "unstake"
        | "lend"
        | "borrow"
        | "repay"
        | "claim_rewards"
        | "add_liquidity"
        | "remove_liquidity"
        | "insurance_contribute"
        | "insurance_claim"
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
      notification_type: [
        "transaction",
        "position_update",
        "price_alert",
        "liquidation_warning",
        "governance",
        "system",
      ],
      pool_type: ["swap", "lending", "staking", "insurance"],
      position_type: [
        "lending",
        "borrowing",
        "staking",
        "liquidity",
        "insurance",
      ],
      transaction_status: ["pending", "confirmed", "failed", "cancelled"],
      transaction_type: [
        "swap",
        "buy",
        "sell",
        "deposit",
        "withdraw",
        "stake",
        "unstake",
        "lend",
        "borrow",
        "repay",
        "claim_rewards",
        "add_liquidity",
        "remove_liquidity",
        "insurance_contribute",
        "insurance_claim",
      ],
    },
  },
} as const
