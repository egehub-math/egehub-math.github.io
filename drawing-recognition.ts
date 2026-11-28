import {recognize} from './board-model.ts';
import type {DrawingAdapter,DrawingItem,ScreenPoint} from './drawing-model.ts';
// Recognition uses screen coordinates; every resulting point is rebound to the original plane.
export function straightenDrawing(item:DrawingItem,adapter:DrawingAdapter):DrawingItem|null{
 if(item.kind!=='pen')return null;const projected=item.anchors.map(anchor=>adapter.project(anchor));if(projected.some(p=>!p))return null;
 const match=recognize(projected as ScreenPoint[]);if(!match)return null;let points=match.points;
 if(match.kind==='ellipse'){const [a,b]=points,cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,rx=Math.abs(b.x-a.x)/2,ry=Math.abs(b.y-a.y)/2;points=Array.from({length:129},(_,n)=>({x:cx+rx*Math.cos(n/128*Math.PI*2),y:cy+ry*Math.sin(n/128*Math.PI*2)}));}
 else if(match.kind==='rect'){const [a,b]=points;points=[a,{x:b.x,y:a.y},b,{x:a.x,y:b.y},a];}
 const anchors=points.map(p=>adapter.pick(p.x,p.y,item.anchors[0],false));if(anchors.some(a=>!a))return null;
 return {...item,kind:match.kind==='line'?'line':'pen',anchors:anchors as DrawingItem['anchors']};
}
