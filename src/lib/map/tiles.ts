export type MapPixel = {id:number;x:number;y:number;status:"available"|"owned"|"listed";color:string;asking_price_cents:number|null};
export type MapFilter = "all"|"mine"|"listed"|"recently-sold"|"recently-updated"|"unowned";
export type Tile = {x:number;y:number;size:number};
export const WORLD=1000;
const sizes=[1000,500,250,125,64,32,16,8,4,2,1];
export function viewportTiles(left:number,top:number,right:number,bottom:number):Tile[] {
  const x0=Math.max(0,Math.floor(left)),y0=Math.max(0,Math.floor(top));
  const x1=Math.min(WORLD-1,Math.floor(right)),y1=Math.min(WORLD-1,Math.floor(bottom));
  if(x0>x1||y0>y1)return [];
  const span=Math.max(x1-x0+1,y1-y0+1);
  const size=[...sizes].reverse().find(s=>s>=span)??WORLD;
  const tiles:Tile[]=[];
  for(let y=Math.floor(y0/size)*size;y<=y1;y+=size)
    for(let x=Math.floor(x0/size)*size;x<=x1;x+=size)tiles.push({x,y,size});
  return tiles.sort((a,b)=>Math.hypot(a.x+a.size/2-(x0+x1)/2,a.y+a.size/2-(y0+y1)/2)-Math.hypot(b.x+b.size/2-(x0+x1)/2,b.y+b.size/2-(y0+y1)/2));
}
export function splitTile(tile:Tile):Tile[] {
  if(tile.size<=1)return [];
  const a=Math.floor(tile.size/2),b=tile.size-a;
  return [{x:tile.x,y:tile.y,size:a},{x:tile.x+a,y:tile.y,size:b},
    {x:tile.x,y:tile.y+a,size:b},{x:tile.x+a,y:tile.y+a,size:b}];
}
export function tileBounds(t:Tile) {return {minX:t.x,minY:t.y,maxX:Math.min(WORLD-1,t.x+t.size-1),maxY:Math.min(WORLD-1,t.y+t.size-1)};}
export function tileKey(t:Tile,filter:MapFilter){return `${filter}:${t.x}:${t.y}:${t.size}`;}
export async function walkTiles(tiles:Tile[],read:(tile:Tile)=>Promise<boolean>,signal:AbortSignal) {
  const queue=tiles.slice(),seen=new Set<string>();
  while(queue.length&&!signal.aborted) {
    const batch=queue.splice(0,6).filter(tile=>{
      if(tile.x>=WORLD||tile.y>=WORLD)return false;
      const key=`${tile.x}:${tile.y}:${tile.size}`;if(seen.has(key))return false;
      seen.add(key);return true;
    });
    const results=await Promise.all(batch.map(async tile=>({tile,split:await read(tile)})));
    for(const result of results)if(result.split)queue.push(...splitTile(result.tile));
  }
}
