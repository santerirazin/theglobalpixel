import {createClient} from "@/lib/supabase/client";
import {walkTiles,tileBounds,tileKey,type MapFilter,type MapPixel,type Tile} from "@/lib/map/tiles";
type Entry={rows:MapPixel[];split:boolean;expires:number};
const cache=new Map<string,Entry>();
let generation=0, cachedRows=0;
const TTL=90000, MAX_ROWS=120000;
export function invalidateMapTiles(){generation++;cache.clear();cachedRows=0;}
function remember(key:string,entry:Entry) {
  const previous=cache.get(key);if(previous)cachedRows-=previous.rows.length;
  cache.delete(key);cache.set(key,entry);cachedRows+=entry.rows.length;
  while(cache.size>256||cachedRows>MAX_ROWS) {
    const first=cache.entries().next().value;if(!first)break;
    cache.delete(first[0]);cachedRows-=first[1].rows.length;
  }
}
async function readTile(tile:Tile,filter:MapFilter,signal:AbortSignal,onPage:(rows:MapPixel[])=>void):Promise<boolean> {
  const key=tileKey(tile,filter),entry=filter==="mine"?undefined:cache.get(key);
  if(entry&&entry.expires>Date.now()){onPage(entry.rows);return entry.split;}
  const version=generation,b=tileBounds(tile),db=createClient(),rows:MapPixel[]=[];
  for(let offset=0;offset<5000;offset+=1000) {
    if(signal.aborted)throw new Error("Aborted");
    const result=await db.rpc("get_map_pixels",{p_min_x:b.minX,p_max_x:b.maxX,p_min_y:b.minY,p_max_y:b.maxY,p_filter:filter})
      .order("id",{ascending:true}).range(offset,offset+999).abortSignal(signal);
    if(result.error)throw new Error(result.error.message);
    const page=(result.data??[]) as MapPixel[];
    if(signal.aborted)throw new Error("Aborted");
    rows.push(...page);if(page.length)onPage(page);
    if(page.length<1000)break;
  }
  const split=rows.length>=5000 && tile.size>1 && (b.maxX-b.minX+1)*(b.maxY-b.minY+1)>5000;
  if(filter!=="mine"&&version===generation&&!signal.aborted)remember(key,{rows:split?[]:rows,split,expires:Date.now()+TTL});
  return split;
}
export async function loadMapTiles(tiles:Tile[],filter:MapFilter,signal:AbortSignal,onPage:(rows:MapPixel[])=>void) {
  await walkTiles(tiles,tile=>readTile(tile,filter,signal,onPage),signal);
}
