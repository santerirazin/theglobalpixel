export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        { id: string; username: string; avatar_url: string | null; created_at: string },
        { id: string; username: string; avatar_url?: string | null; created_at?: string },
        { username?: string; avatar_url?: string | null }
      >;
      pixels: Table<
        { id: number; x: number; y: number; status: "available" | "owned" | "listed"; owner_id: string | null; created_at: string },
        { id: number; x: number; y: number; status?: "available" | "owned" | "listed"; owner_id?: string | null; created_at?: string },
        { status?: "available" | "owned" | "listed"; owner_id?: string | null }
      >;
      listings: Table<
        { id: string; pixel_id: number; seller_id: string; price_cents: number; status: "active" | "cancelled" | "sold"; created_at: string; updated_at: string },
        { id?: string; pixel_id: number; seller_id: string; price_cents: number; status?: "active" | "cancelled" | "sold"; created_at?: string; updated_at?: string },
        { price_cents?: number; status?: "active" | "cancelled" | "sold"; updated_at?: string }
      >;
      trades: Table<
        { id: string; pixel_id: number; buyer_id: string; seller_id: string | null; price_cents: number; fee_cents: number; seller_proceeds_cents: number; idempotency_key: string; created_at: string },
        { id?: string; pixel_id: number; buyer_id: string; seller_id?: string | null; price_cents: number; fee_cents?: number; seller_proceeds_cents: number; idempotency_key: string; created_at?: string },
        never
      >;
      wallets: Table<
        { user_id: string; demo_balance_cents: number; updated_at: string },
        { user_id: string; demo_balance_cents?: number; updated_at?: string },
        { demo_balance_cents?: number; updated_at?: string }
      >;
      wallet_transactions: Table<
        { id: string; user_id: string; amount_cents: number; transaction_type: "demo_credit" | "purchase" | "sale" | "fee" | "adjustment"; reference_id: string | null; created_at: string },
        { id?: string; user_id: string; amount_cents: number; transaction_type: "demo_credit" | "purchase" | "sale" | "fee" | "adjustment"; reference_id?: string | null; created_at?: string },
        never
      >;
      pixel_ownership_history: Table<
        { id: number; pixel_id: number; previous_owner_id: string | null; new_owner_id: string; transaction_id: string; created_at: string },
        { id?: never; pixel_id: number; previous_owner_id?: string | null; new_owner_id: string; transaction_id: string; created_at?: string },
        never
      >;
      settings: Table<
        { key: string; value: Json; updated_at: string },
        { key: string; value: Json; updated_at?: string },
        { value?: Json; updated_at?: string }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
