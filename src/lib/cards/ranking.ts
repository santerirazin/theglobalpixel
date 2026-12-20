export function topCards<T extends {id:number;credits:number;purchasedAt:number}>(cards:readonly T[]):T[] {
  return [...cards].sort((a,b)=>b.credits-a.credits||a.purchasedAt-b.purchasedAt||a.id-b.id).slice(0,10);
}
