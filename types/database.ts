export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDef<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: never[];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.4";
  };
  public: {
    Tables: {
      accounts: TableDef<
        {
          id: string;
          business_id: string;
          created_by: string | null;
          name: string;
          account_type: string;
          account_subtype: string | null;
          currency_code: string;
          status: string;
          routing_number: string | null;
          account_mask: string | null;
          available_balance_cents: number;
          current_balance_cents: number;
          ledger_balance_cents: number;
          is_primary: boolean;
          opened_at: string;
          last_synced_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name" | "account_type"
      >;

      audit_logs: TableDef<
        {
          id: string;
          business_id: string;
          user_id: string | null;
          account_id: string | null;
          entity_type: string;
          entity_id: string | null;
          action: string;
          amount_cents: number | null;
          status: string;
          ip_address: unknown;
          user_agent: string | null;
          request_id: string | null;
          occurred_at: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "entity_type" | "action"
      >;

      bills: TableDef<
        {
          id: string;
          business_id: string;
          account_id: string | null;
          recipient_id: string | null;
          created_by: string | null;
          title: string;
          bill_number: string | null;
          amount_cents: number;
          currency_code: string;
          status: string;
          due_date: string;
          scheduled_for: string | null;
          paid_at: string | null;
          frequency: string;
          memo: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "title" | "amount_cents" | "due_date"
      >;

      businesses: TableDef<
        {
          id: string;
          owner_user_id: string | null;
          legal_name: string;
          display_name: string;
          slug: string;
          support_email: string | null;
          support_phone: string | null;
          tax_id_masked: string | null;
          website_url: string | null;
          industry: string | null;
          country_code: string;
          base_currency_code: string;
          onboarding_status: string;
          is_active: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "legal_name" | "display_name" | "slug"
      >;

      cards: TableDef<
        {
          id: string;
          business_id: string;
          account_id: string;
          owner_user_id: string | null;
          card_type: string;
          brand: string;
          status: string;
          nickname: string | null;
          last_four: string;
          spending_limit_cents: number | null;
          spent_today_cents: number;
          spent_cycle_cents: number;
          currency_code: string;
          expires_month: number | null;
          expires_year: number | null;
          frozen_at: string | null;
          cancelled_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "account_id" | "last_four"
      >;

      categories: TableDef<
        {
          id: string;
          business_id: string;
          name: string;
          slug: string;
          category_type: string;
          color_token: string | null;
          is_system: boolean;
          is_active: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name" | "slug"
      >;

      compliance_records: TableDef<
        {
          id: string;
          business_id: string;
          owner_user_id: string | null;
          record_type: string;
          status: string;
          due_at: string | null;
          completed_at: string | null;
          review_cycle: string | null;
          notes: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "record_type"
      >;

      documents: TableDef<
        {
          id: string;
          business_id: string;
          uploaded_by: string | null;
          document_type: string;
          related_entity_type: string | null;
          related_entity_id: string | null;
          file_name: string;
          file_path: string;
          mime_type: string;
          file_size_bytes: number;
          checksum: string | null;
          status: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        | "business_id"
        | "document_type"
        | "file_name"
        | "file_path"
        | "mime_type"
        | "file_size_bytes"
      >;

      goals: TableDef<
        {
          id: string;
          business_id: string;
          account_id: string | null;
          created_by: string | null;
          name: string;
          description: string | null;
          target_amount_cents: number;
          current_amount_cents: number;
          target_date: string | null;
          status: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name" | "target_amount_cents"
      >;

      integrations: TableDef<
        {
          id: string;
          business_id: string;
          created_by: string | null;
          provider: string;
          integration_type: string;
          status: string;
          external_account_id: string | null;
          encrypted_config: Json;
          last_synced_at: string | null;
          error_message: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "provider" | "integration_type"
      >;

      kyc_documents: TableDef<
        {
          id: string;
          business_id: string;
          user_id: string | null;
          document_id: string;
          compliance_record_id: string | null;
          document_kind: string;
          verification_status: string;
          verified_by: string | null;
          issued_at: string | null;
          expires_at: string | null;
          verification_notes: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "document_id" | "document_kind"
      >;

      merchants: TableDef<
        {
          id: string;
          business_id: string;
          name: string;
          merchant_category_code: string | null;
          website_url: string | null;
          support_email: string | null;
          support_phone: string | null;
          location: Json;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name"
      >;

      notifications: TableDef<
        {
          id: string;
          business_id: string;
          user_id: string;
          account_id: string | null;
          notification_type: string;
          title: string;
          message: string;
          severity: string;
          status: string;
          delivery_channel: string;
          sent_at: string | null;
          read_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "user_id" | "notification_type" | "title" | "message"
      >;

      permissions: TableDef<
        {
          id: string;
          business_id: string;
          team_id: string;
          user_id: string;
          granted_by: string | null;
          role: string;
          can_manage_accounts: boolean;
          can_manage_transfers: boolean;
          can_manage_cards: boolean;
          can_manage_bills: boolean;
          can_manage_team: boolean;
          can_view_compliance: boolean;
          is_active: boolean;
          granted_at: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "team_id" | "user_id" | "role"
      >;

      recipients: TableDef<
        {
          id: string;
          business_id: string;
          created_by: string | null;
          name: string;
          recipient_type: string;
          delivery_method: string;
          email: string | null;
          phone_number: string | null;
          bank_name: string | null;
          routing_number: string | null;
          account_mask: string | null;
          status: string;
          is_verified: boolean;
          verified_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name"
      >;

      rules: TableDef<
        {
          id: string;
          business_id: string;
          category_id: string | null;
          created_by: string | null;
          name: string;
          description: string | null;
          match_field: string;
          operator: string;
          match_value: string;
          priority: number;
          auto_apply: boolean;
          is_active: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name" | "match_field" | "operator" | "match_value"
      >;

      statements: TableDef<
        {
          id: string;
          business_id: string;
          account_id: string;
          generated_by: string | null;
          statement_month: number;
          statement_year: number;
          period_start: string;
          period_end: string;
          opening_balance_cents: number;
          closing_balance_cents: number;
          total_inflow_cents: number;
          total_outflow_cents: number;
          file_path: string | null;
          status: string;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        | "business_id"
        | "account_id"
        | "statement_month"
        | "statement_year"
        | "period_start"
        | "period_end"
      >;

      subscriptions: TableDef<
        {
          id: string;
          business_id: string;
          merchant_id: string | null;
          account_id: string | null;
          created_by: string | null;
          name: string;
          billing_frequency: string;
          status: string;
          amount_cents: number;
          started_at: string | null;
          next_billing_at: string | null;
          cancelled_at: string | null;
          description: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name" | "billing_frequency" | "amount_cents"
      >;

      teams: TableDef<
        {
          id: string;
          business_id: string;
          created_by: string | null;
          name: string;
          description: string | null;
          team_type: string;
          is_default: boolean;
          is_active: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "name"
      >;

      team_members: TableDef<
        {
          id: string;
          business_id: string;
          team_id: string | null;
          user_id: string | null;
          invited_by: string | null;
          email: string;
          full_name: string | null;
          role: string;
          status: string;
          invited_at: string;
          accepted_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "email" | "role"
      >;

      transactions: TableDef<
        {
          id: string;
          business_id: string;
          account_id: string;
          category_id: string | null;
          merchant_id: string | null;
          external_id: string | null;
          transaction_type: string;
          payment_rail: string;
          status: string;
          direction: string;
          amount_cents: number;
          description: string;
          memo: string | null;
          counterparty_name: string | null;
          posted_at: string;
          settled_at: string | null;
          pending: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        | "business_id"
        | "account_id"
        | "transaction_type"
        | "direction"
        | "amount_cents"
        | "description"
      >;

      transfers: TableDef<
        {
          id: string;
          business_id: string;
          from_account_id: string;
          to_account_id: string | null;
          recipient_id: string | null;
          initiated_by: string | null;
          transfer_type: string;
          transfer_rail: string;
          status: string;
          amount_cents: number;
          fee_cents: number;
          reference: string | null;
          description: string | null;
          scheduled_for: string | null;
          processed_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          failure_reason: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "business_id" | "from_account_id" | "transfer_type" | "amount_cents"
      >;

      users: TableDef<
        {
          id: string;
          auth_user_id: string;
          business_id: string | null;
          legal_first_name: string;
          legal_last_name: string;
          work_email: string;
          phone_number: string | null;
          date_of_birth: string | null;
          job_title: string | null;
          avatar_url: string | null;
          timezone: string;
          locale: string;
          two_factor_enabled: boolean;
          email_verified_at: string | null;
          last_login_at: string | null;
          onboarding_status: string;
          is_active: boolean;
          metadata: Json;
          created_at: string;
          updated_at: string;
        },
        "auth_user_id" | "legal_first_name" | "legal_last_name" | "work_email"
      >;
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      current_business_id: {
        Args: never;
        Returns: string;
      };
      current_profile_id: {
        Args: never;
        Returns: string;
      };
      is_business_member: {
        Args: {
          target_business_id: string;
        };
        Returns: boolean;
      };
    };

    Enums: {
      [_ in never]: never;
    };

    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof DatabaseWithoutInternals,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer Row;
    }
    ? Row
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer Row;
      }
      ? Row
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer Insert;
    }
    ? Insert
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer Insert;
      }
      ? Insert
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer Update;
    }
    ? Update
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer Update;
      }
      ? Update
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
