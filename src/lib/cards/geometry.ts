export const SIDE = 100;
export const CARD_COUNT = SIDE * SIDE;
export const CARD_WIDTH = 112;
export const CARD_HEIGHT = 72;
export const GAP = 7;
export const STEP_X = CARD_WIDTH + GAP;
export const STEP_Y = CARD_HEIGHT + GAP;
export const WORLD_WIDTH = SIDE * STEP_X - GAP;
export const WORLD_HEIGHT = SIDE * STEP_Y - GAP;
export const START_CREDITS = 10_000;
export const MIN_CREDITS = 199;

export type CardSearchResult = {id:number; error?:never} | {id?:never; error:string};
export function parseCardNumber(value:string):CardSearchResult {
  if(!value) return {error:"Enter a card number."};
  if(!/^[0-9]+$/.test(value)) return {error:"Use numbers only."};
  const id=Number(value);
  if(!Number.isSafeInteger(id)||id<1||id>CARD_COUNT) return {error:"Enter a number from 1 to 10,000."};
  return {id};
}

export type Camera = {x: number; y: number; zoom: number};
export type Viewport = {width: number; height: number};
export function overview(view: Viewport): Camera {
  return {x: WORLD_WIDTH/2, y: WORLD_HEIGHT/2, zoom: Math.min(view.width/WORLD_WIDTH, view.height/WORLD_HEIGHT)*.94};
}
export function cardCenter(id: number) {
  return {x: ((id-1)%SIDE)*STEP_X+CARD_WIDTH/2, y: Math.floor((id-1)/SIDE)*STEP_Y+CARD_HEIGHT/2};
}
export function cardAt(x: number, y: number): number | null {
  if (x < 0 || y < 0 || x >= WORLD_WIDTH || y >= WORLD_HEIGHT) return null;
  const col = Math.floor(x/STEP_X), row = Math.floor(y/STEP_Y);
  if (col >= SIDE || row >= SIDE || x%STEP_X >= CARD_WIDTH || y%STEP_Y >= CARD_HEIGHT) return null;
  return row*SIDE+col+1;
}
export function clampCamera(camera: Camera, view: Viewport): Camera {
  const fit = overview(view).zoom;
  const zoom = Math.max(fit, Math.min(3, camera.zoom));
  const clamp = (v: number, extent: number, visible: number) => visible >= extent ? extent/2 : Math.max(0, Math.min(extent, v));
  return {x: clamp(camera.x,WORLD_WIDTH,view.width/zoom), y: clamp(camera.y,WORLD_HEIGHT,view.height/zoom), zoom};
}
export function zoomAt(camera: Camera, view: Viewport, px: number, py: number, factor: number): Camera {
  const zoom = Math.max(overview(view).zoom, Math.min(3, camera.zoom*factor));
  const dx = px-view.width/2, dy = py-view.height/2;
  return clampCamera({x:camera.x+dx/camera.zoom-dx/zoom, y:camera.y+dy/camera.zoom-dy/zoom, zoom},view);
}
