/**
 * Nearby Deals — Supabase Database Types
 *
 * `profiles` maps to application "users" (1:1 with auth.users).
 * Regenerate after schema changes:
 *   npx supabase gen types typescript --project-id <id> > types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "consumer" | "business_owner" | "both";

export type OfferType =
  | "discount"
  | "happy_hour"
  | "bogo"
  | "free_with_purchase"
  | "special_event"
  | "student";

export type OfferStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "expired"
  | "cancelled";

export type OfferClaimStatus = "claimed" | "redeemed" | "cancelled" | "expired";

export type OfferViewSource = "map" | "list" | "detail" | "favorite";

/** Application alias — public user row */
export type User = Profile;

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_default_city_id_fkey";
            columns: ["default_city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: Category;
        Insert: CategoryInsert;
        Update: CategoryUpdate;
        Relationships: [];
      };
      businesses: {
        Row: Business;
        Insert: BusinessInsert;
        Update: BusinessUpdate;
        Relationships: [
          {
            foreignKeyName: "businesses_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "businesses_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      offers: {
        Row: Offer;
        Insert: OfferInsert;
        Update: OfferUpdate;
        Relationships: [
          {
            foreignKeyName: "offers_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      offer_views: {
        Row: OfferView;
        Insert: OfferViewInsert;
        Update: OfferViewUpdate;
        Relationships: [
          {
            foreignKeyName: "offer_views_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offer_views_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      offer_claims: {
        Row: OfferClaim;
        Insert: OfferClaimInsert;
        Update: OfferClaimUpdate;
        Relationships: [
          {
            foreignKeyName: "offer_claims_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offer_claims_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      favorite_offers: {
        Row: FavoriteOffer;
        Insert: FavoriteOfferInsert;
        Update: FavoriteOfferUpdate;
        Relationships: [
          {
            foreignKeyName: "favorite_offers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorite_offers_offer_id_fkey";
            columns: ["offer_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id"];
          },
        ];
      };
      favorite_businesses: {
        Row: FavoriteBusiness;
        Insert: FavoriteBusinessInsert;
        Update: FavoriteBusinessUpdate;
        Relationships: [
          {
            foreignKeyName: "favorite_businesses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorite_businesses_business_id_fkey";
            columns: ["business_id"];
            isOneToOne: false;
            referencedRelation: "businesses";
            referencedColumns: ["id"];
          },
        ];
      };
      cities: {
        Row: City;
        Insert: CityInsert;
        Update: CityUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_nearby_offers: {
        Args: {
          p_lat: number;
          p_lng: number;
          p_radius_m?: number;
          p_category_ids?: string[] | null;
          p_city_id?: string | null;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: NearbyOfferRow[];
      };
      get_offer_detail: {
        Args: {
          p_offer_id: string;
          p_lat?: number | null;
          p_lng?: number | null;
        };
        Returns: Json;
      };
      refresh_offer_statuses: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// ---------------------------------------------------------------------------
// profiles (users)
// ---------------------------------------------------------------------------

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  default_city_id: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export type ProfileInsert = {
  id: string;
  display_name?: string | null;
  avatar_url?: string | null;
  role?: UserRole;
  default_city_id?: string | null;
  phone?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ProfileUpdate = Partial<Omit<ProfileInsert, "id">>;

// ---------------------------------------------------------------------------
// categories
// ---------------------------------------------------------------------------

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CategoryInsert = {
  id?: string;
  slug: string;
  name: string;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CategoryUpdate = Partial<Omit<CategoryInsert, "id">>;

// ---------------------------------------------------------------------------
// businesses
// ---------------------------------------------------------------------------

export interface Business {
  id: string;
  owner_id: string;
  category_id: string;
  city_id: string;
  name: string;
  description: string | null;
  address_line: string | null;
  latitude: number;
  longitude: number;
  logo_path: string | null;
  phone: string | null;
  website: string | null;
  is_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type BusinessInsert = {
  id?: string;
  owner_id: string;
  category_id: string;
  city_id: string;
  name: string;
  description?: string | null;
  address_line?: string | null;
  latitude: number;
  longitude: number;
  logo_path?: string | null;
  phone?: string | null;
  website?: string | null;
  is_verified?: boolean;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type BusinessUpdate = Partial<Omit<BusinessInsert, "id" | "owner_id">>;

// ---------------------------------------------------------------------------
// offers
// ---------------------------------------------------------------------------

export interface Offer {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  offer_type: OfferType;
  discount_percent: number | null;
  discount_amount: number | null;
  terms: string | null;
  image_path: string | null;
  starts_at: string;
  ends_at: string;
  status: OfferStatus;
  created_at: string;
  updated_at: string;
}

export type OfferInsert = {
  id?: string;
  business_id: string;
  title: string;
  description?: string | null;
  offer_type: OfferType;
  discount_percent?: number | null;
  discount_amount?: number | null;
  terms?: string | null;
  image_path?: string | null;
  starts_at: string;
  ends_at: string;
  status?: OfferStatus;
  created_at?: string;
  updated_at?: string;
};

export type OfferUpdate = Partial<Omit<OfferInsert, "id" | "business_id">>;

// ---------------------------------------------------------------------------
// offer_views
// ---------------------------------------------------------------------------

export interface OfferView {
  id: string;
  offer_id: string;
  user_id: string | null;
  session_id: string | null;
  source: OfferViewSource;
  viewer_lat: number | null;
  viewer_lng: number | null;
  created_at: string;
}

export type OfferViewInsert = {
  id?: string;
  offer_id: string;
  user_id?: string | null;
  session_id?: string | null;
  source?: OfferViewSource;
  viewer_lat?: number | null;
  viewer_lng?: number | null;
  created_at?: string;
};

export type OfferViewUpdate = Partial<Omit<OfferViewInsert, "id" | "offer_id">>;

// ---------------------------------------------------------------------------
// offer_claims
// ---------------------------------------------------------------------------

export interface OfferClaim {
  id: string;
  offer_id: string;
  user_id: string;
  status: OfferClaimStatus;
  claimed_at: string;
  redeemed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export type OfferClaimInsert = {
  id?: string;
  offer_id: string;
  user_id: string;
  status?: OfferClaimStatus;
  claimed_at?: string;
  redeemed_at?: string | null;
  cancelled_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type OfferClaimUpdate = Partial<
  Omit<OfferClaimInsert, "id" | "offer_id" | "user_id">
>;

// ---------------------------------------------------------------------------
// favorites (normalized junction tables)
// ---------------------------------------------------------------------------

export interface FavoriteOffer {
  user_id: string;
  offer_id: string;
  created_at: string;
}

export type FavoriteOfferInsert = {
  user_id: string;
  offer_id: string;
  created_at?: string;
};

export type FavoriteOfferUpdate = Partial<
  Omit<FavoriteOfferInsert, "user_id" | "offer_id">
>;

export interface FavoriteBusiness {
  user_id: string;
  business_id: string;
  created_at: string;
}

export type FavoriteBusinessInsert = {
  user_id: string;
  business_id: string;
  created_at?: string;
};

export type FavoriteBusinessUpdate = Partial<
  Omit<FavoriteBusinessInsert, "user_id" | "business_id">
>;

/** Discriminated union for client-side favorite handling */
export type Favorite =
  | ({ kind: "offer" } & FavoriteOffer)
  | ({ kind: "business" } & FavoriteBusiness);

// ---------------------------------------------------------------------------
// cities (supporting entity for geo expansion)
// ---------------------------------------------------------------------------

export interface City {
  id: string;
  slug: string;
  name: string;
  country_code: string;
  timezone: string;
  center_lat: number;
  center_lng: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CityInsert = {
  id?: string;
  slug: string;
  name: string;
  country_code: string;
  timezone?: string;
  center_lat: number;
  center_lng: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CityUpdate = Partial<Omit<CityInsert, "id">>;

// ---------------------------------------------------------------------------
// RPC result shapes
// ---------------------------------------------------------------------------

export interface NearbyOfferRow {
  offer_id: string;
  title: string;
  description: string | null;
  offer_type: OfferType;
  discount_percent: number | null;
  discount_amount: number | null;
  image_path: string | null;
  starts_at: string;
  ends_at: string;
  status: OfferStatus;
  business_id: string;
  business_name: string;
  business_lat: number;
  business_lng: number;
  category_id: string;
  category_slug: string;
  category_name: string;
  city_id: string;
  distance_m: number;
}

export interface OfferDetailPayload {
  offer: Offer;
  business: Business & {
    category: Pick<Category, "id" | "slug" | "name">;
  };
  distance_m: number | null;
  favorite_count: number;
  view_count: number;
  claim_count: number;
}

// ---------------------------------------------------------------------------
// Supabase client helper
// ---------------------------------------------------------------------------

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
