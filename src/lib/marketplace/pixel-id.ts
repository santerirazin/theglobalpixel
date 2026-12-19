export function formatPixelId(id:number) {return "#"+String(id).padStart(6,"0");}
export function pixelSearchRanges(value:string):{min:number;max:number}[]|null {
  const raw=value.trim().replace(/^#/,"");
  if(!raw)return null;
  if(!/^\d{1,7}$/.test(raw))return [];
  const n=Number(raw),ranges:{min:number;max:number}[]=[];
  if(raw.length<=6) {
    const factor=10**(6-raw.length),min=Math.max(1,n*factor),max=Math.min(999999,(n+1)*factor-1);
    if(min<=max)ranges.push({min,max});
  }
  if("1000000".startsWith(raw))ranges.push({min:1000000,max:1000000});
  if(n>=1&&n<=1000000&&!raw.startsWith("0"))ranges.push({min:n,max:n});
  return ranges;
}
export function matchesPixelId(id:number,value:string) {
  const ranges=pixelSearchRanges(value);
  return ranges===null||ranges.some(r=>id>=r.min&&id<=r.max);
}
