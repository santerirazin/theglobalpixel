import {createClient} from "@/lib/supabase/client";
import {walkTiles,tileBounds,tileKey,type MapFilter,type MapPixel,type Tile} from "@/lib/map/tiles";

type Entry={rows:MapPixel[];split:boolean;expires:number};
const cache=new Map<string,Entry>();
let generation=0,cachedRows=0;
const TTL=180000,MAX_ROWS=120000,PAGE_SIZE=1000;
export function invalidateMapTiles(){generation++;cache.clear();cachedRows=0;}
function remember(key:string,entry:Entry){
  const previous=cache.get(key);if(previous)cachedRows-=previous.rows.length;
  cache.delete(key);cache.set(key,entry);cachedRows+=entry.rows.length;
  while(cache.size>256||cachedRows>MAX_ROWS){
    const first=cache.entries().next().value;if(!first)break;
    cache.delete(first[0]);cachedRows-=first[1].rows.length;
  }
}
function wait(ms:number,signal:AbortSignal){
  return new Promise<void>((resolve,reject)=>{
    if(signal.aborted){reject(new Error("Aborted"));return;}
    const timer=setTimeout(()=>{signal.removeEventListener("abort",abort);resolve();},ms);
    function abort(){clearTimeout(timer);reject(new Error("Aborted"));}
    signal.addEventListener("abort",abort,{once:true});
  });
}
async function requestTile(db:ReturnType<typeof createClient>,tile:Tile,filter:MapFilter,signal:AbortSignal):Promise<MapPixel[]>{
  const b=tileBounds(tile);
  for(let attempt=0;attempt<3;attempt++){
    if(signal.aborted)throw new Error("Aborted");
    const controller=new AbortController();
    const abort=()=>controller.abort();
    signal.addEventListener("abort",abort,{once:true});
    const timeout=setTimeout(abort,12000);
    try{
      const result=await db.rpc("get_map_pixels",{p_min_x:b.minX,p_max_x:b.maxX,p_min_y:b.minY,p_max_y:b.maxY,p_filter:filter})
        .range(0,PAGE_SIZE-1).abortSignal(controller.signal);
      if(result.error){
        const error=new Error(result.error.message) as Error & {transient?:boolean};
        error.transient=result.status===0||result.status===429||result.status>=500;
        throw error;
      }
      return (result.data??[]) as MapPixel[];
    }catch(error){
      if(signal.aborted)throw error;
      const transient=controller.signal.aborted||error instanceof TypeError||
        (typeof error==="object"&&error!==null&&"transient" in error&&error.transient===true);
      if(!transient||attempt===2)throw error;
    }finally{
      clearTimeout(timeout);signal.removeEventListener("abort",abort);
    }
    await wait(350*2**attempt,signal);
  }
  throw new Error("Map request failed.");
}
async function readTile(db:ReturnType<typeof createClient>,tile:Tile,filter:MapFilter,signal:AbortSignal,onPage:(rows:MapPixel[])=>void):Promise<boolean>{
  const key=tileKey(tile,filter),entry=filter==="mine"?undefined:cache.get(key);
  if(entry&&entry.expires>Date.now()){onPage(entry.rows);return entry.split;}
  const version=generation,b=tileBounds(tile);
  const rows=await requestTile(db,tile,filter,signal);
  if(signal.aborted)throw new Error("Aborted");
  const area=(b.maxX-b.minX+1)*(b.maxY-b.minY+1);
  // A full page may be truncated by the API. Subdivide immediately instead
  // of fetching four more pages that will be fetched again in child tiles.
  const split=rows.length>=PAGE_SIZE&&tile.size>1&&area>PAGE_SIZE;
  if(rows.length)onPage(rows);
  if(filter!=="mine"&&version===generation)remember(key,{rows,split,expires:Date.now()+TTL});
  return split;
}
export async function loadMapTiles(tiles:Tile[],filter:MapFilter,signal:AbortSignal,onPage:(rows:MapPixel[])=>void){
  const db=createClient();
  const failures:string[]=[];
  await walkTiles(tiles,async tile=>{
    try{return await readTile(db,tile,filter,signal,onPage);}
    catch(error){
      if(!signal.aborted)failures.push(error instanceof Error?error.message:"Map data could not be loaded.");
      return false;
    }
  },signal);
  return failures;
}
