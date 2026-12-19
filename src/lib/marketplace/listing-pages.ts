import {createClient} from "@/lib/supabase/client";
import {pixelSearchRanges} from "./pixel-id";
import type {ActiveListing} from "@/components/marketplace/ActiveListingCards";
export async function fetchListingPage(search:string,offset:number,signal:AbortSignal):Promise<ActiveListing[]> {
  const ranges=pixelSearchRanges(search);
  if(ranges&&ranges.length===0)return [];
  let query=createClient().from("marketplace_listings").select("id, pixel_id, x, y, color, username, price_cents, created_at");
  if(ranges)query=query.or(ranges.map(r=>`and(pixel_id.gte.${r.min},pixel_id.lte.${r.max})`).join(","));
  const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+99).abortSignal(signal);
  if(error)throw error;
  return (data??[]) as ActiveListing[];
}
