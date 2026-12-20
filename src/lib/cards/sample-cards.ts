import type {LocalCard} from "./wall-state";

// Illustrative cards are generated only on request and never stored as purchases.
export async function makeSampleCards():Promise<LocalCard[]> {
  const designs=[
    {id:1284,name:"Northline Studio",country:"GB",background:"#142126",ink:"#dce9e4",accent:"#86ad9d",caption:"Architecture & design"},
    {id:3741,name:"Form & Field",country:"US",background:"#e9dfd0",ink:"#392b25",accent:"#b77758",caption:"Independent design practice"},
    {id:6842,name:"Aster Works",country:"JP",background:"#202333",ink:"#f1eef9",accent:"#aca3df",caption:"Creative technology"}
  ];
  return Promise.all(designs.map(async design=>{
    const canvas=document.createElement("canvas");canvas.width=1120;canvas.height=720;
    const ctx=canvas.getContext("2d");
    if(!ctx)throw new Error("Canvas is unavailable.");
    ctx.fillStyle=design.background;ctx.fillRect(0,0,1120,720);
    ctx.save();ctx.translate(870,325);ctx.rotate(-.35);
    ctx.strokeStyle=design.accent;ctx.lineWidth=2;
    for(let i=0;i<18;i++){
      ctx.beginPath();ctx.ellipse(0,0,60+i*15,100+i*18,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle=design.ink;ctx.font="500 58px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(design.name,70,480,750);
    ctx.font="400 24px -apple-system, BlinkMacSystemFont, sans-serif";ctx.fillText(design.caption,73,530,700);
    ctx.fillStyle=design.accent;ctx.fillRect(73,98,52,5);
    const image=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare sample.")),"image/webp",.9));
    const small=document.createElement("canvas");small.width=336;small.height=216;
    const bitmap=await createImageBitmap(image);
    const smallCtx=small.getContext("2d");
    if(!smallCtx){bitmap.close();throw new Error("Canvas is unavailable.");}
    smallCtx.drawImage(bitmap,0,0,336,216);bitmap.close();
    const thumbnail=await new Promise<Blob>((resolve,reject)=>small.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare thumbnail.")),"image/webp",.9));
    return {id:design.id,name:design.name,country:design.country,information:design.caption,links:[],image,thumbnail,credits:500,purchasedAt:0};
  }));
}
