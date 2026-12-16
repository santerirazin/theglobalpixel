import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { id } = await params;
  const pixelId = Number(id);
  if (!Number.isSafeInteger(pixelId) || pixelId < 1 || pixelId > 1_000_000) {
    return NextResponse.json({ error: "Invalid pixel ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("pixels").select("id, x, y, status, owner_id").eq("id", pixelId).maybeSingle();
  if (error) return NextResponse.json({ error: "Unable to read pixel data." }, { status: 503 });
  if (!data) return NextResponse.json({ error: "Pixel not found." }, { status: 404 });

  const [listingResult, ownerResult] = await Promise.all([
    data.status === "listed"
      ? supabase.from("listings").select("price_cents").eq("pixel_id", data.id).eq("status", "active").maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    data.owner_id
      ? supabase.from("profiles").select("username").eq("id", data.owner_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (listingResult.error || ownerResult.error) return NextResponse.json({ error: "Unable to read pixel details." }, { status: 503 });
  return NextResponse.json({ ...data, listing: listingResult.data, owner: ownerResult.data }, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" } });
}
