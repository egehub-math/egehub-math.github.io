import {bounds,rotatePoint,selectedWithSheets,type Item,type Point} from './board-model.ts';
export type ResizeSession={ids:string[],corner:number,start:Point,frame:{x:number,y:number,w:number,h:number,angle:number},uniform:boolean,minSize:number};
export function beginResize(items:Item[],ids:string[],corner:number,start:Point,minSize=1):ResizeSession|null{
 const selected=items.filter(i=>ids.includes(i.id)),affected=selectedWithSheets(items,ids);if(!selected.length||affected.some(i=>i.kind==='page'))return null;
 const one=selected.length===1?selected[0]:null,box=one?{x:one.x,y:one.y,w:one.w,h:one.h}:bounds(selected);
 return {ids:affected.map(i=>i.id),corner,start,frame:{...box,angle:one?.angle??0},uniform:affected.length>1,minSize};
}
export function resizeSelection(items:Item[],session:ResizeSession,p:Point,keepAspect=false):Item[]{
 const {frame:f,corner}=session,center={x:f.x+f.w/2,y:f.y+f.h/2},a=f.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=p.x-session.start.x,dy=p.y-session.start.y;
 if(Math.hypot(dx,dy)<1e-10)return items;
 const right=corner===1||corner===2,bottom=corner>=2,sx=right?1:-1,sy=bottom?1:-1,localX=dx*c+dy*s,localY=-dx*s+dy*c;
 let w=Math.max(session.minSize,f.w+sx*localX),h=Math.max(session.minSize,f.h+sy*localY),rx=f.w>1e-9?w/f.w:1,ry=f.h>1e-9?h/f.h:1;
 if(keepAspect||session.uniform){const ratio=Math.abs(rx-1)>Math.abs(ry-1)?rx:ry,minRatio=session.minSize/Math.max(1e-9,Math.min(f.w||Infinity,f.h||Infinity));rx=ry=Math.max(ratio,minRatio);w=f.w*rx;h=f.h*ry;}
 const fixed=rotatePoint({x:f.x+(right?0:f.w),y:f.y+(bottom?0:f.h)},center,f.angle),chosen=new Set(session.ids);
 const map=(point:Point)=>{const x=point.x-fixed.x,y=point.y-fixed.y,lx=(x*c+y*s)*rx,ly=(-x*s+y*c)*ry;return {x:fixed.x+lx*c-ly*s,y:fixed.y+lx*s+ly*c};};
 return items.map(item=>{if(!chosen.has(item.id))return item;const next=map({x:item.x+item.w/2,y:item.y+item.h/2}),nw=item.w*rx,nh=item.h*ry;return {...item,x:next.x-nw/2,y:next.y-nh/2,w:nw,h:nh,points:item.points.map(p=>({x:p.x*rx,y:p.y*ry}))};});
}
