export function relativeLuminance(hex:string):number {
  const value=/^#?([\da-f]{6})$/i.exec(hex)?.[1];
  if(!value)return 0.5;
  const channel=(offset:number)=>{
    const c=parseInt(value.slice(offset,offset+2),16)/255;
    return c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;
  };
  return 0.2126*channel(0)+0.7152*channel(2)+0.0722*channel(4);
}
export function colorContrast(a:string,b:string):number {
  const x=relativeLuminance(a),y=relativeLuminance(b);
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
export function pixelOutline(color:string):string {
  return relativeLuminance(color)>0.42?"#26364B":"#E5EEFC";
}
