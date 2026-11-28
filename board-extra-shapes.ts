import type {Kind,Point} from './board-model';
export type ExtraShape=Extract<Kind,'parallelogram'|'rhombus'|'pentagon'|'hexagon'|'octagon'|'star5'|'star6'|'semicircle'|'arc'>;
export const extraShapes:[ExtraShape,string,string][]=[
 ['parallelogram','Параллелограмм','M7 5h15l-5 14H2Z'],
 ['rhombus','Ромб','M12 2 22 12 12 22 2 12Z'],
 ['pentagon','Правильный пятиугольник','M12 2 22 9 18 21H6L2 9Z'],
 ['hexagon','Правильный шестиугольник','M7 3h10l5 9-5 9H7L2 12Z'],
 ['octagon','Правильный восьмиугольник','M8 2h8l6 6v8l-6 6H8l-6-6V8Z'],
 ['star5','Пятиконечная звезда','m12 2 3 7 7 .7-5.5 4.8 1.8 7.5-6.3-4-6.3 4 1.8-7.5L2 9.7 7 9Z'],
 ['star6','Шестиконечная звезда','M12 2 15 7h6l-3 5 3 5h-6l-3 5-3-5H3l3-5-3-5h6Z'],
 ['semicircle','Полукруг','M2 18a10 10 0 0 1 20 0Z'],
 ['arc','Дуга','M2 18a10 10 0 0 1 20 0']
];
export const extraShapeIds=new Set<string>(extraShapes.map(([id])=>id));
export function extraShapePoints(kind:Kind,a:Point,b:Point):Point[]|null{
 if(!extraShapeIds.has(kind))return null;const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(b.x-a.x),h=Math.abs(b.y-a.y);
 if(kind==='parallelogram')return [{x:x+w*.25,y},{x:x+w,y},{x:x+w*.75,y:y+h},{x,y:y+h},{x:x+w*.25,y}];
 if(kind==='rhombus')return [{x:x+w/2,y},{x:x+w,y:y+h/2},{x:x+w/2,y:y+h},{x,y:y+h/2},{x:x+w/2,y}];
 if(kind==='semicircle'||kind==='arc'){const r=Math.min(w/2,h),cx=x+w/2,base=y+(h-r)/2+r,points=Array.from({length:65},(_,n)=>({x:cx-r*Math.cos(n/64*Math.PI),y:base-r*Math.sin(n/64*Math.PI)}));return kind==='semicircle'?[...points,points[0]]:points;}
 const star=kind==='star5'||kind==='star6',sides=kind==='pentagon'||kind==='star5'?5:kind==='hexagon'||kind==='star6'?6:8,count=star?sides*2:sides,angle=kind==='hexagon'?0:kind==='octagon'?Math.PI/8:-Math.PI/2;
 const unit=Array.from({length:count},(_,n)=>{const r=star&&n%2?kind==='star5'?(3-Math.sqrt(5))/2:1/Math.sqrt(3):1,t=angle+n*Math.PI*2/count;return {x:Math.cos(t)*r,y:Math.sin(t)*r};});
 const minX=Math.min(...unit.map(p=>p.x)),maxX=Math.max(...unit.map(p=>p.x)),minY=Math.min(...unit.map(p=>p.y)),maxY=Math.max(...unit.map(p=>p.y));
 // Keep regular polygons and stars regular, even when the drag box is not square.
 const scale=Math.min(w/(maxX-minX),h/(maxY-minY)),ox=x+(w-(maxX-minX)*scale)/2,oy=y+(h-(maxY-minY)*scale)/2;
 const points=unit.map(p=>({x:ox+(p.x-minX)*scale,y:oy+(p.y-minY)*scale}));return [...points,points[0]];
}
