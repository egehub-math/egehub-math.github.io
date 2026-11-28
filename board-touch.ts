export type BoardView={x:number,y:number,z:number};
export type TouchPoint={x:number,y:number};
export type BoardPinch={view:BoardView,center:TouchPoint,distance:number,anchor:TouchPoint};
const clampZoom=(z:number)=>Math.max(.03,Math.min(5,z));
export function beginBoardPinch(view:BoardView,a:TouchPoint,b:TouchPoint):BoardPinch{const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2};return {view:{...view},center,distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),anchor:{x:(center.x-view.x)/view.z,y:(center.y-view.y)/view.z}};}
export function moveBoardPinch(start:BoardPinch,a:TouchPoint,b:TouchPoint):BoardView{const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),z=clampZoom(start.view.z*distance/start.distance);return {x:center.x-start.anchor.x*z,y:center.y-start.anchor.y*z,z};}
export function initialPdfView(page:{x:number,y:number,w:number,h:number},viewport:{width:number,height:number}):BoardView{const z=clampZoom(Math.min(1.5,Math.max(1,viewport.width-48)/Math.max(1,page.w),Math.max(1,viewport.height-48)/Math.max(1,page.h)));return {x:(viewport.width-page.w*z)/2-page.x*z,y:(viewport.height-page.h*z)/2-page.y*z,z};}
// Pointer lifecycle is separate from drawing, so a second finger can roll back the provisional stroke.
export function createBoardTouchNavigation(callbacks:{view:()=>BoardView,change:(view:BoardView)=>void,capture:()=>void,rollback:()=>void,finish:()=>void}){
 const points=new Map<number,TouchPoint>();let pinch:BoardPinch|null=null,suppressed=false;
 const pair=()=>[...points.values()].slice(0,2) as [TouchPoint,TouchPoint];
 return {
  down(id:number,p:TouchPoint){if(points.has(id))return !!pinch||suppressed;if(!points.size)callbacks.capture();points.set(id,p);if(points.size===2){callbacks.rollback();pinch=beginBoardPinch(callbacks.view(),...pair());suppressed=true;}return !!pinch||suppressed;},
  move(id:number,p:TouchPoint){if(!points.has(id))return false;points.set(id,p);if(pinch&&points.size>=2)callbacks.change(moveBoardPinch(pinch,...pair()));return !!pinch||suppressed;},
  up(id:number){if(!points.has(id))return false;const consumed=!!pinch||suppressed;points.delete(id);if(pinch&&points.size>=2)pinch=beginBoardPinch(callbacks.view(),...pair());else if(points.size<2)pinch=null;if(!points.size){suppressed=false;callbacks.finish();}return consumed;},
  cancel(){if(points.size)callbacks.rollback();points.clear();pinch=null;suppressed=false;callbacks.finish();},
  has:(id:number)=>points.has(id),get size(){return points.size;}
 };
}
