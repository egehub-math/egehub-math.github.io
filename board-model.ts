import {extraShapePoints} from './board-extra-shapes.ts';
export type Point={x:number,y:number};
export type Kind='pen'|'line'|'rect'|'ellipse'|'triangle'|'equilateral'|'rightTriangle'|'page'|'image'|'trapezoid'|'rightTrapezoidLeft'|'rightTrapezoidRight'|'parallelogram'|'rhombus'|'pentagon'|'hexagon'|'octagon'|'star5'|'star6'|'semicircle'|'arc';
export type Item={id:string,kind:Kind,x:number,y:number,w:number,h:number,color:string,width:number,angle?:number,points:Point[],image?:string,fileName?:string,source?:string,pageIndex?:number,transform?:number[]};
export function bounds(items:Item[]){if(!items.length)return {x:0,y:0,w:595,h:842};const boxes=items.map(itemBounds),pad=Math.max(...items.map(i=>i.width))/2,x=Math.min(...boxes.map(i=>i.x))-pad,y=Math.min(...boxes.map(i=>i.y))-pad;return {x,y,w:Math.max(...boxes.map(i=>i.x+i.w))-x+pad,h:Math.max(...boxes.map(i=>i.y+i.h))-y+pad};}
export function shapePoints(kind:Kind,a:Point,b:Point,shift=false):Point[]{
 const extra=extraShapePoints(kind,a,b);if(extra)return extra;
 let dx=b.x-a.x,dy=b.y-a.y;
 if(shift&&kind==='line'){const angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4,r=Math.hypot(dx,dy);dx=Math.cos(angle)*r;dy=Math.sin(angle)*r;}
 else if(shift&&['rect','ellipse','triangle','rightTriangle'].includes(kind)){const size=Math.max(Math.abs(dx),Math.abs(dy));dx=(dx<0?-1:1)*size;dy=(dy<0?-1:1)*size;}
 if(kind==='equilateral'||(kind==='triangle'&&shift)){const size=Math.max(Math.abs(dx),Math.abs(dy)*2/Math.sqrt(3));dx=(dx<0?-1:1)*size;dy=(dy<0?-1:1)*size*Math.sqrt(3)/2;}
 const end={x:a.x+dx,y:a.y+dy};
 if(['trapezoid','rightTrapezoidLeft','rightTrapezoidRight'].includes(kind)){const x=Math.min(a.x,end.x),y=Math.min(a.y,end.y),w=Math.abs(dx),h=Math.abs(dy),left=kind==='rightTrapezoidLeft'?0:kind==='rightTrapezoidRight'?.35:.25,right=kind==='rightTrapezoidRight'?1:kind==='rightTrapezoidLeft'?.65:.75;return [{x:x+w*left,y},{x:x+w*right,y},{x:x+w,y:y+h},{x,y:y+h},{x:x+w*left,y}];}
 if(kind==='triangle'||kind==='equilateral'){const x=Math.min(a.x,end.x),y=Math.min(a.y,end.y),w=Math.abs(dx),h=Math.abs(dy);const apex=kind==='triangle'&&!shift?.35:.5;return [{x:x+w*apex,y},{x:x+w,y:y+h},{x,y:y+h},{x:x+w*apex,y}];}
 if(kind==='rightTriangle')return [a,{x:a.x,y:end.y},end,a];
 return [a,end];
}
export function drawing(kind:Kind,points:Point[],color:string,width:number):Item{const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));return {id:crypto.randomUUID(),kind,x,y,w:Math.max(...points.map(p=>p.x))-x,h:Math.max(...points.map(p=>p.y))-y,color,width,points:points.map(p=>({x:p.x-x,y:p.y-y}))};}
export function outline(i:Item):Point[]{if(i.kind==='rect')return [{x:0,y:0},{x:i.w,y:0},{x:i.w,y:i.h},{x:0,y:i.h},{x:0,y:0}];if(i.kind==='ellipse')return Array.from({length:129},(_,n)=>({x:i.w/2*(1+Math.cos(n/128*Math.PI*2)),y:i.h/2*(1+Math.sin(n/128*Math.PI*2))}));return i.points;}
export function inside(i:Item,p:Item){return itemCorners(i).every(point=>{const local=worldToItem(p,point);return local.x>=-1e-7&&local.y>=-1e-7&&local.x<=p.w+1e-7&&local.y<=p.h+1e-7;});}
// Recognize only deliberate outlines; handwriting and short pauses remain untouched.
export function recognize(points:Point[]):{kind:Kind,points:Point[]}|null{
 if(points.length<8)return null;
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y)),w=maxX-minX,h=maxY-minY,diag=Math.hypot(w,h);if(diag<24)return null;
 const first=points[0],last=points.at(-1)!,distance=(p:Point,a:Point,b:Point)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);};
 let length=0;for(let n=1;n<points.length;n++)length+=Math.hypot(points[n].x-points[n-1].x,points[n].y-points[n-1].y);
 if(Math.hypot(last.x-first.x,last.y-first.y)>diag*.65&&length<diag*1.25&&points.every(p=>distance(p,first,last)<diag*.06))return {kind:'line',points:[first,last]};
 if(w<16||h<16||Math.hypot(last.x-first.x,last.y-first.y)>diag*.23||length>diag*4.2)return null;
 // Uniform arc-length sampling prevents a slow corner from dominating the score.
 const sampled:Point[]=[];const step=length/80;let accumulated=0,next=0;for(let n=1;n<points.length;n++){const a=points[n-1],b=points[n],len=Math.hypot(b.x-a.x,b.y-a.y);while(len&&next<=accumulated+len){const t=(next-accumulated)/len;sampled.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});next+=step;}accumulated+=len;}
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2,radial=sampled.map(p=>Math.abs(Math.hypot((p.x-cx)/(w/2),(p.y-cy)/(h/2))-1));
 if(radial.reduce((a,b)=>a+b,0)/radial.length<.105&&Math.max(...radial)<.30){const ratio=w/h;const size=(w+h)/2;return {kind:'ellipse',points:ratio>.8&&ratio<1.25?[{x:cx-size/2,y:cy-size/2},{x:cx+size/2,y:cy+size/2}]:[{x:minX,y:minY},{x:maxX,y:maxY}]};}

 const simplify=(ps:Point[],eps:number):Point[]=>{if(ps.length<3)return ps;let far=0,index=0;for(let n=1;n<ps.length-1;n++){const d=distance(ps[n],ps[0],ps.at(-1)!);if(d>far){far=d;index=n;}}return far>eps?[...simplify(ps.slice(0,index+1),eps).slice(0,-1),...simplify(ps.slice(index),eps)]:[ps[0],ps.at(-1)!];};
 const reduced=simplify([...sampled,sampled[0]],diag*.09);let corners=reduced.slice(0,-1);if(corners.length>=4){const a=corners.at(-1)!,b=corners[0],c=corners[1];if(distance(b,a,c)<diag*.08)corners=corners.slice(1);}
 if(corners.length===4){const ordered=[...corners].sort((a,b)=>a.y-b.y),top=ordered.slice(0,2).sort((a,b)=>a.x-b.x),bottom=ordered.slice(2).sort((a,b)=>a.x-b.x);if(Math.abs(top[0].y-top[1].y)<h*.15&&Math.abs(bottom[0].y-bottom[1].y)<h*.15){const tw=top[1].x-top[0].x,bw=bottom[1].x-bottom[0].x;if(Math.min(tw,bw)>w*.18&&Math.abs(tw-bw)>w*.15){const left=Math.abs(top[0].x-bottom[0].x)<w*.12,right=Math.abs(top[1].x-bottom[1].x)<w*.12,kind:Kind=left?'rightTrapezoidLeft':right?'rightTrapezoidRight':'trapezoid';return {kind,points:shapePoints(kind,{x:minX,y:minY},{x:maxX,y:maxY})};}}}
 const edge=sampled.map(p=>Math.min(Math.abs(p.x-minX),Math.abs(p.x-maxX),Math.abs(p.y-minY),Math.abs(p.y-maxY)));if(edge.reduce((a,b)=>a+b,0)/edge.length<Math.min(w,h)*.07)return {kind:'rect',points:[{x:minX,y:minY},{x:maxX,y:maxY}]};
 if(corners.length===3){const area=Math.abs((corners[1].x-corners[0].x)*(corners[2].y-corners[0].y)-(corners[1].y-corners[0].y)*(corners[2].x-corners[0].x));if(area>w*h*.35)return {kind:'triangle',points:[...corners,corners[0]]};}
 return null;
}
// Split vector strokes against the swept circular eraser. Remaining fragments are independent objects.
export function erasePixels(items:Item[],from:Point,to:Point,radius:number):Item[]{
 const vx=to.x-from.x,vy=to.y-from.y,length2=vx*vx+vy*vy;
 const distance=(p:Point)=>{const t=length2?Math.max(0,Math.min(1,((p.x-from.x)*vx+(p.y-from.y)*vy)/length2)):0;return Math.hypot(p.x-from.x-t*vx,p.y-from.y-t*vy);};
 let changed=false;
 const next=items.flatMap(item=>{
  if(item.kind==='page'||item.kind==='image')return [item];const r=radius+item.width/2,box=itemBounds(item);
  if(box.x+box.w<Math.min(from.x,to.x)-r||box.x>Math.max(from.x,to.x)+r||box.y+box.h<Math.min(from.y,to.y)-r||box.y>Math.max(from.y,to.y)+r)return [item];
  const points=worldOutline(item);let cut=false;const fragments:Point[][]=[];let current:Point[]=[];
  const finish=()=>{if(current.length>1)fragments.push(current);current=[];};
  for(let n=1;n<points.length;n++){
   const a=points[n-1],b=points[n],dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy;
   if(A<1e-12){if(distance(a)<r)cut=true;else if(!current.length)current=[a,b];continue;}
   const ts=[0,1];
   for(const center of [from,to]){const ox=a.x-center.x,oy=a.y-center.y,B=2*(ox*dx+oy*dy),C=ox*ox+oy*oy-r*r,D=B*B-4*A*C;if(D>=0){const root=Math.sqrt(D);for(const t of [(-B-root)/(2*A),(-B+root)/(2*A)])if(t>0&&t<1)ts.push(t);}}
   if(length2){const cross=(a.x-from.x)*vy-(a.y-from.y)*vx,delta=dx*vy-dy*vx;if(Math.abs(delta)>1e-12){const limit=r*Math.sqrt(length2);for(const t of [(limit-cross)/delta,(-limit-cross)/delta])if(t>0&&t<1)ts.push(t);}}
   ts.sort((a,b)=>a-b);
   for(let k=1;k<ts.length;k++){const lo=ts[k-1],hi=ts[k];if(hi-lo<1e-10)continue;const point=(t:number)=>({x:a.x+dx*t,y:a.y+dy*t});if(distance(point((lo+hi)/2))<r){cut=true;finish();}else{const start=point(lo),end=point(hi);if(current.length&&Math.hypot(current.at(-1)!.x-start.x,current.at(-1)!.y-start.y)>1e-6)finish();if(!current.length)current.push(start);current.push(end);}}
  }
  finish();if(!cut)return [item];changed=true;
  if(fragments.length>1){const first=fragments[0],last=fragments.at(-1)!;if(Math.hypot(first[0].x-last.at(-1)!.x,first[0].y-last.at(-1)!.y)<1e-6){fragments[0]=[...last,...first.slice(1)];fragments.pop();}}
  return fragments.map(ps=>drawing('pen',ps,item.color,item.width));
 });return changed?next:items;
}
export function selectedWithSheets(items:Item[],ids:string[]){const chosen=new Set(ids),sheets=items.filter(i=>(i.kind==='page'||i.kind==='image')&&chosen.has(i.id));return items.filter(i=>chosen.has(i.id)||(isBoardInk(i)&&sheets.some(p=>inside(i,p))));}
export function cloneSelection(items:Item[],ids:string[],offset=24){return selectedWithSheets(items,ids).map(i=>({...i,id:crypto.randomUUID(),x:i.x+offset,y:i.y+offset,points:i.points.map(p=>({...p}))}));}
export function inMarquee(items:Item[],a:Point,b:Point){const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x),h=Math.abs(a.y-b.y);return items.filter(i=>{const box=itemBounds(i);return box.x>=x&&box.y>=y&&box.x+box.w<=x+w&&box.y+box.h<=y+h;}).map(i=>i.id);}
export function pointerAction(tool:string,button:number,space:boolean):'pan'|'laser'|'marquee'|'erase'|'move'|'draw'{return button!==0||space||tool==='pan'?'pan':tool==='laser'?'laser':tool==='marquee'?'marquee':tool==='eraser'?'erase':tool==='select'?'move':'draw';}
export function snapToRuler(point:Point,ruler:{x:number,y:number,angle:number}|null,tolerance:number):Point{if(!ruler)return point;const angle=ruler.angle*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle),t=Math.max(0,Math.min(400,(point.x-ruler.x)*dx+(point.y-ruler.y)*dy)),projected={x:ruler.x+t*dx,y:ruler.y+t*dy};return Math.hypot(point.x-projected.x,point.y-projected.y)<=tolerance?projected:point;}
export type RulerPlacement={x:number,y:number,angle:number};
export type RulerGuide={ruler:RulerPlacement,edge:0|46,width:number};
function rulerLocal(p:Point,r:RulerPlacement){const a=r.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x-r.x,y=p.y-r.y;return {x:x*c+y*s,y:-x*s+y*c};}
export function followRuler(p:Point,g:RulerGuide):Point{const local=rulerLocal(p,g.ruler),x=Math.max(0,Math.min(400,local.x)),y=g.edge+(g.edge===0?-1:1)*g.width/2,a=g.ruler.angle*Math.PI/180;return {x:g.ruler.x+x*Math.cos(a)-y*Math.sin(a),y:g.ruler.y+x*Math.sin(a)+y*Math.cos(a)};}
export function startRulerGuide(p:Point,ruler:RulerPlacement|null,tolerance:number,width:number):RulerGuide|null{if(!ruler)return null;const local=rulerLocal(p,ruler);if(local.x< -tolerance||local.x>400+tolerance||local.y< -tolerance||local.y>46+tolerance)return null;return {ruler:{...ruler},edge:Math.abs(local.y)<Math.abs(local.y-46)?0:46,width};}
export function crossedRulerGuide(from:Point,to:Point,ruler:RulerPlacement|null,width:number):RulerGuide|null{if(!ruler)return null;const a=rulerLocal(from,ruler),b=rulerLocal(to,ruler),dx=b.x-a.x,dy=b.y-a.y;let lo=0,hi=1;for(const [value,delta,min,max] of [[a.x,dx,0,400],[a.y,dy,0,46]]){if(Math.abs(delta)<1e-10){if(value<min||value>max)return null;}else{const t1=(min-value)/delta,t2=(max-value)/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return null;}}const y=a.y+dy*lo;return {ruler:{...ruler},edge:Math.abs(y)<Math.abs(y-46)?0:46,width};}
export function imagePlacement(width:number,height:number,center:Point,maxWidth:number,maxHeight:number){const scale=Math.min(1,maxWidth/width,maxHeight/height);return {x:center.x-width*scale/2,y:center.y-height*scale/2,w:width*scale,h:height*scale};}
export function isBoardInk(item:Item){return item.kind!=='page'&&item.kind!=='image';}
export function eraseObject(items:Item[],point:Point,radius:number):Item[]{const target=[...items].reverse().find(item=>{if(!isBoardInk(item))return false;const r=radius+item.width/2,box=itemBounds(item);if(point.x<box.x-r||point.x>box.x+box.w+r||point.y<box.y-r||point.y>box.y+box.h+r)return false;const ps=worldOutline(item);return ps.some((p,n)=>{const a=ps[Math.max(0,n-1)],dx=p.x-a.x,dy=p.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy)<=r;});});return target?items.filter(i=>i.id!==target.id):items;}
export function selectionDragId(items:Item[],ids:string[],point:Point,targetId?:string){const selected=items.filter(i=>ids.includes(i.id)),target=items.find(i=>i.id===targetId);if(selected.length&&selected.every(isBoardInk)&&(!target||!isBoardInk(target))){const b=bounds(selected);if(point.x>=b.x&&point.x<=b.x+b.w&&point.y>=b.y&&point.y<=b.y+b.h)return selected[0].id;}return targetId;}

export function rotatePoint(p:Point,center:Point,angle:number):Point{const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=p.x-center.x,y=p.y-center.y;return {x:center.x+x*c-y*s,y:center.y+x*s+y*c};}
export function itemToWorld(item:Item,point:Point):Point{return rotatePoint({x:item.x+point.x,y:item.y+point.y},{x:item.x+item.w/2,y:item.y+item.h/2},item.angle??0);}
export function worldToItem(item:Item,point:Point):Point{const p=rotatePoint(point,{x:item.x+item.w/2,y:item.y+item.h/2},-(item.angle??0));return {x:p.x-item.x,y:p.y-item.y};}
export function itemCorners(item:Item){return [{x:0,y:0},{x:item.w,y:0},{x:item.w,y:item.h},{x:0,y:item.h}].map(p=>itemToWorld(item,p));}
export function itemBounds(item:Item){const points=itemCorners(item),x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));return {x,y,w:Math.max(...points.map(p=>p.x))-x,h:Math.max(...points.map(p=>p.y))-y};}
export function worldOutline(item:Item){return outline(item).map(p=>itemToWorld(item,p));}
export function rotateSelection(items:Item[],ids:string[],angle:number,center:Point){const chosen=new Set(selectedWithSheets(items,ids).map(i=>i.id));return items.map(i=>{if(!chosen.has(i.id))return i;const next=rotatePoint({x:i.x+i.w/2,y:i.y+i.h/2},center,angle);return {...i,x:next.x-i.w/2,y:next.y-i.h/2,angle:((i.angle??0)+angle)%360};});}
