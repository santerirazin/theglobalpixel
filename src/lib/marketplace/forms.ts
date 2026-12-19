export function parsePixelId(value:string):number|null {
  if(!/^\d{1,7}$/.test(value.trim()))return null;
  const id=Number(value.trim());return Number.isSafeInteger(id)&&id>=1&&id<=1000000?id:null;
}
export function parseUsdCents(value:string):number|null {
  const clean=value.trim();
  if(!/^\d{1,7}(\.\d{1,2})?$/.test(clean))return null;
  const [whole,fraction=""]=clean.split(".");
  const cents=Number(whole)*100+Number(fraction.padEnd(2,"0"));
  return cents>0?cents:null;
}
