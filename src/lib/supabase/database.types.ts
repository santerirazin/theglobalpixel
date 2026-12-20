export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Functions: {
      publish_wall_card: { Args: { p_card_number: number; p_name: string; p_information: string; p_country_code: string | null; p_links: Json; p_image_data: string; p_thumbnail_data: string; p_edit_code: string }; Returns: undefined };
      verify_wall_card_edit_code: { Args: { p_card_number: number; p_edit_code: string }; Returns: string | null };
      update_published_wall_card: { Args: { p_card_number: number; p_session_token: string; p_name: string; p_information: string; p_country_code: string | null; p_links: Json; p_image_data: string; p_thumbnail_data: string }; Returns: undefined };
      claim_demo_credits: { Args: Record<PropertyKey, never>; Returns: number };
      create_pixel_listing: { Args: { p_pixel_id: number; p_price_cents: number }; Returns: string };
      cancel_pixel_listing: { Args: { p_listing_id: string }; Returns: undefined };
      purchase_pixel: { Args: { p_pixel_id: number; p_idempotency_key: string }; Returns: Database["public"]["Tables"]["trades"]["Row"] };
      purchase_pixels: { Args: { p_pixel_ids: number[]; p_idempotency_key: string }; Returns: number };
      create_pixel_bundle_listing: { Args: { p_pixel_ids: number[]; p_price_cents: number }; Returns: string };
      cancel_pixel_bundle_listing: { Args: { p_bundle_id: string }; Returns: undefined };
      purchase_pixel_bundle: { Args: { p_bundle_id: string; p_idempotency_key: string }; Returns: number };
      get_active_pixel_bundles: { Args: Record<PropertyKey, never>; Returns: { id: string; is_mine: boolean; username: string; pixel_ids: number[]; price_cents: number; created_at: string }[] };
      set_pixel_colors: { Args: { p_pixel_ids: number[]; p_color: string }; Returns: number };
      market_summary: { Args: Record<PropertyKey, never>; Returns: { completed_trades: number; total_volume_cents: number; average_sale_cents: number | null; latest_sale_cents: number | null; active_listings: number; lowest_asking_cents: number | null }[] };
      get_market_analytics: { Args: { p_since: string | null; p_bucket: string }; Returns: { period: string; average_price_cents: number; trade_count: number; volume_cents: number }[] };
      get_market_price_distribution: { Args: { p_since?: string | null }; Returns: { bucket: number; lowest_price_cents: number; highest_price_cents: number; trade_count: number; volume_cents: number }[] };
      portfolio_summary: { Args: Record<PropertyKey, never>; Returns: { owned_pixels: number; total_purchase_cost_cents: number; current_listings: number; demo_balance_cents: number }[] };
      delete_current_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      get_pixel_detail: { Args: { p_pixel_id: number }; Returns: { pixel_id: number; x: number; y: number; status: "available" | "owned" | "listed"; color: string; owner_username: string | null; is_mine: boolean; asking_price_cents: number | null; primary_price_cents: number | null; ownership_changes: number }[] };
      get_map_pixels: { Args: { p_min_x: number; p_max_x: number; p_min_y: number; p_max_y: number; p_filter?: string }; Returns: { id: number; x: number; y: number; status: "available" | "owned" | "listed"; color: string; asking_price_cents: number | null }[] };
      my_owned_pixels: { Args: Record<PropertyKey, never>; Returns: { id: number; x: number; y: number; status: "available" | "owned" | "listed"; color: string; updated_at: string }[] };
      my_active_listings: { Args: Record<PropertyKey, never>; Returns: { id: string; pixel_id: number; price_cents: number; created_at: string }[] };
      my_market_activity: { Args: Record<PropertyKey, never>; Returns: { trade_id: string; pixel_id: number; side: "purchase" | "sale"; price_cents: number; fee_cents: number; created_at: string }[] };
      my_pixel_history: { Args: Record<PropertyKey, never>; Returns: { id: number; pixel_id: number; direction: "received" | "transferred"; previous_owner_exists: boolean; created_at: string }[] };
    };
    Tables: {
      published_wall_cards: Table<
        { card_number: number; name: string; information: string; country_code: string | null; links: Json; image_data: string; thumbnail_data: string; purchased_at: string; updated_at: string },
        { card_number: number; name: string; information?: string; country_code?: string | null; links?: Json; image_data: string; thumbnail_data: string; purchased_at?: string; updated_at?: string },
        { name?: string; information?: string; country_code?: string | null; links?: Json; image_data?: string; thumbnail_data?: string; updated_at?: string }
      >;
      profiles: Table<
        { id: string; username: string; avatar_url: string | null; created_at: string },
        { id: string; username: string; avatar_url?: string | null; created_at?: string },
        { username?: string; avatar_url?: string | null }
      >;
      pixels: Table<
        { id: number; x: number; y: number; status: "available" | "owned" | "listed"; owner_id: string | null; color: string; created_at: string; updated_at: string },
        { id: number; x: number; y: number; status?: "available" | "owned" | "listed"; owner_id?: string | null; color?: string; created_at?: string; updated_at?: string },
        { status?: "available" | "owned" | "listed"; owner_id?: string | null; color?: string; updated_at?: string }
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
      user_settings: Table<
        { user_id: string; theme: "system" | "dark" | "light"; notifications_enabled: boolean; tutorial_completed: boolean; created_at: string; updated_at: string },
        { user_id: string; theme?: "system" | "dark" | "light"; notifications_enabled?: boolean; tutorial_completed?: boolean; created_at?: string; updated_at?: string },
        { theme?: "system" | "dark" | "light"; notifications_enabled?: boolean; tutorial_completed?: boolean; updated_at?: string }
      >;
    };
    Views: {
      marketplace_listings: { Row: { id: string; pixel_id: number; x: number; y: number; color: string; price_cents: number; created_at: string; username: string }; Relationships: [] };
      public_market_activity: { Row: { id: string; pixel_id: number; price_cents: number; fee_cents: number; created_at: string; sale_type: "initial" | "secondary" }; Relationships: [] };
      public_pixel_history: { Row: { id: number; pixel_id: number; created_at: string }; Relationships: [] };
      public_profiles: { Row: { username: string; avatar_url: string | null; created_at: string }; Relationships: [] };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
