import {createClient} from "@/lib/supabase/client";
import type {Json} from "@/lib/supabase/database.types";
import type {LocalCard, CardLink} from "./wall-state";

function encodeImage(blob:Blob):Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>typeof reader.result==="string"?resolve(reader.result):reject(new Error("Could not read image."));
    reader.onerror=()=>reject(new Error("Could not read image."));
    reader.readAsDataURL(blob);
  });
}
function decodeImage(data:string):Blob {
  const match=/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if(!match)throw new Error("Invalid card image.");
  const bytes=atob(match[2]);
  return new Blob([Uint8Array.from(bytes,c=>c.charCodeAt(0))],{type:match[1]});
}
function linksFrom(value:unknown):CardLink[] {
  if(!Array.isArray(value))return [];
  return value.filter((link):link is CardLink=>!!link&&typeof link.label==="string"&&typeof link.url==="string"&&/^https?:\/\//i.test(link.url)).slice(0,20);
}

// Fetch small images in pages. The full image is fetched when a card is opened.
export async function readSharedCards():Promise<LocalCard[]> {
  const client=createClient();
  const cards:LocalCard[]=[];
  for(let offset=0;;offset+=100) {
    const {data,error}=await client.from("published_wall_cards")
      .select("card_number,name,information,country_code,links,thumbnail_data,purchased_at")
      .order("card_number").range(offset,offset+99);
    if(error)throw new Error("Could not load the shared wall: "+error.message);
    for(const row of data??[]) {
      const thumbnail=decodeImage(row.thumbnail_data);
      cards.push({id:row.card_number,name:row.name,information:row.information,country:row.country_code??"",
        links:linksFrom(row.links),image:thumbnail,thumbnail,credits:500,purchasedAt:Date.parse(row.purchased_at)});
    }
    if(!data||data.length<100)break;
  }
  return cards;
}

export async function readSharedImage(id:number):Promise<Blob> {
  const {data,error}=await createClient().from("published_wall_cards").select("image_data").eq("card_number",id).single();
  if(error||!data)throw new Error("Could not load the card image.");
  return decodeImage(data.image_data);
}

// Inserts use the card number as the primary key, so simultaneous purchases cannot overwrite a card.
export function createEditingCode():string {
  const range=0x100000000;
  const ceiling=Math.floor(range/1_000_000)*1_000_000;
  const value=new Uint32Array(1);
  do { crypto.getRandomValues(value); } while(value[0]>=ceiling);
  return String(value[0]%1_000_000).padStart(6,"0");
}

export async function publishSharedCard(card:LocalCard,editCode:string):Promise<LocalCard[]> {
  const [image,thumbnail]=await Promise.all([encodeImage(card.image),encodeImage(card.thumbnail)]);
  const {error}=await createClient().rpc("publish_wall_card",{
    p_card_number:card.id,p_name:card.name,p_information:card.information,p_country_code:card.country||null,
    p_links:JSON.parse(JSON.stringify(card.links)) as Json,p_image_data:image,p_thumbnail_data:thumbnail,p_edit_code:editCode
  });
  if(error)throw new Error(error.code==="23505"?"This card has already been purchased.": "Could not publish card: "+error.message);
  return readSharedCards();
}

export async function updateSharedCard(card:LocalCard,sessionToken:string):Promise<LocalCard[]> {
  const [image,thumbnail]=await Promise.all([encodeImage(card.image),encodeImage(card.thumbnail)]);
  const {error}=await createClient().rpc("update_published_wall_card",{
    p_card_number:card.id,p_session_token:sessionToken,p_name:card.name,p_information:card.information,
    p_country_code:card.country||null,p_links:JSON.parse(JSON.stringify(card.links)) as Json,p_image_data:image,p_thumbnail_data:thumbnail
  });
  if(error)throw new Error("Could not save card changes: "+error.message);
  return readSharedCards();
}
