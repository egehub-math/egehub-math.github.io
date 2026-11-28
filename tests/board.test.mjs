import assert from 'node:assert/strict';
import {PDFDocument,degrees,PDFName} from 'pdf-lib';
import {drawing,shapePoints,recognize,erasePixels,eraseObject,selectionDragId,selectedWithSheets,cloneSelection,inMarquee,pointerAction,snapToRuler,startRulerGuide,followRuler,crossedRulerGuide,imagePlacement,itemToWorld,worldToItem,itemBounds,worldOutline,rotateSelection,inside} from '../board-model.ts';
import {boardPdf} from '../board-pdf.ts';
const a={x:10,y:20},b={x:150,y:70};
for(const kind of ['rect','ellipse','rightTriangle']){const p=shapePoints(kind,a,b,true);assert.equal(Math.abs(p[1].y-p[0].y),140);}
const equi=shapePoints('equilateral',a,b);const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);assert(Math.abs(len(equi[0],equi[1])-len(equi[1],equi[2]))<1e-6);
const circle=Array.from({length:100},(_,n)=>({x:100+70*Math.cos(n/99*Math.PI*2)*(1+.015*Math.sin(n)),y:100+70*Math.sin(n/99*Math.PI*2)}));assert.equal(recognize(circle)?.kind,'ellipse');
const line=Array.from({length:40},(_,n)=>({x:n*5,y:n*3+Math.sin(n)*.5}));assert.equal(recognize(line)?.kind,'line');
assert.equal(recognize(Array.from({length:70},(_,n)=>({x:n*3,y:Math.sin(n*.5)*50}))),null);
const rect=[{x:0,y:0},{x:150,y:0},{x:150,y:90},{x:0,y:90},{x:0,y:0}];const interpolate=ps=>ps.slice(1).flatMap((p,n)=>Array.from({length:25},(_,j)=>({x:ps[n].x+(p.x-ps[n].x)*j/24,y:ps[n].y+(p.y-ps[n].y)*j/24})));assert.equal(recognize(interpolate(rect))?.kind,'rect');
assert.equal(recognize(interpolate([{x:70,y:0},{x:140,y:100},{x:0,y:100},{x:70,y:0}]))?.kind,'triangle');
const original=await PDFDocument.create();original.addPage([400,600]).drawText('Original vector text');original.addPage([600,400]).setRotation(degrees(90));const bytes=await original.save();
const sheets=[{id:'p1',kind:'page',x:0,y:0,w:400,h:600,color:'#000000',width:0,points:[],source:'doc',pageIndex:0,transform:[1,0,0,-1,0,600]},{id:'p2',kind:'page',x:500,y:0,w:400,h:600,color:'#000000',width:0,points:[],source:'doc',pageIndex:1,transform:[0,1,1,0,0,0]}];
const ink=drawing('line',[{x:20,y:30},{x:150,y:180}],'#5946ff',3);
const result=await PDFDocument.load(await boardPdf([...sheets,ink],new Map([['doc',bytes]])));assert.equal(result.getPageCount(),2);assert.deepEqual(result.getPage(0).getSize(),{width:400,height:600});assert.equal(result.getPage(1).getRotation().angle,90);

const blank=await PDFDocument.load(await boardPdf([drawing('line',[{x:0,y:0},{x:100,y:1200}],'#5946ff',3)],new Map()));assert.equal(blank.getPageCount(),2);
console.log('Passed: Shift geometry, hold recognition, separate original PDF pages with rotation, and A4 pagination.');

const stroke=drawing('line',[{x:0,y:100},{x:200,y:100}],'#5946ff',4);
const pieces=erasePixels([sheets[0],stroke],{x:100,y:100},{x:100,y:100},10);
assert.equal(pieces.length,3);assert.equal(pieces[0],sheets[0]);assert.notEqual(pieces[1].id,pieces[2].id);assert(pieces[1].x+pieces[1].w<100);assert(pieces[2].x>100);
const kept=pieces.filter(i=>i.id!==pieces[1].id);assert(kept.includes(pieces[2]));
assert.equal(erasePixels([stroke],{x:1000,y:1000},{x:1100,y:1100},10)[0],stroke);
const sweep=erasePixels([stroke],{x:100,y:0},{x:100,y:200},10);assert.equal(sweep.length,2);
const ring=drawing('ellipse',[{x:0,y:0},{x:100,y:100}],'#5946ff',3);assert.equal(erasePixels([ring],{x:50,y:0},{x:50,y:0},10).length,1);
assert.equal(erasePixels([stroke],{x:0,y:100},{x:200,y:100},10).length,0);
const erasedPdf=await PDFDocument.load(await boardPdf([...sheets,...pieces.slice(1)],new Map([['doc',bytes]])));assert.equal(erasedPdf.getPageCount(),2);
console.log('Passed: circular pixel erasure splits independent fragments, swept paths leave no gaps, closed outlines stay connected, PDF backgrounds survive and fragments export.');

assert.equal(pointerAction('laser',0,false),'laser');assert.equal(pointerAction('marquee',0,false),'marquee');assert.equal(pointerAction('pen',2,false),'pan');assert.equal(pointerAction('laser',0,true),'pan');
const first=drawing('rect',[{x:10,y:10},{x:60,y:60}],'#5946ff',2),second=drawing('line',[{x:80,y:20},{x:120,y:50}],'#5946ff',2);
assert.deepEqual(inMarquee([first,second],{x:0,y:0},{x:150,y:80}),[first.id,second.id]);assert.deepEqual(inMarquee([first,second],{x:150,y:80},{x:0,y:0}),[first.id,second.id]);
const group=cloneSelection([first,second],[first.id,second.id]);assert.equal(group.length,2);assert.notEqual(group[0].id,first.id);assert.equal(group[1].x-group[0].x,second.x-first.x);assert.notEqual(group[0].points,first.points);
const pageGroup=selectedWithSheets([...sheets,first,second],[sheets[0].id,first.id]);assert.equal(pageGroup.filter(i=>i.id===first.id).length,1);assert.equal(pageGroup.length,3);
const clones=cloneSelection([...sheets,first,second],[sheets[0].id]);assert.equal(clones.length,3);assert.equal(clones[0].source,'doc');assert.equal((await PDFDocument.load(await boardPdf(clones,new Map([['doc',bytes]])))).getPageCount(),1);
console.log('Passed: marquee in both directions, group duplication preserves spacing and PDF attachments, and temporary laser/navigation never create ink.');

assert.deepEqual(snapToRuler({x:60,y:23},{x:10,y:20,angle:0},5),{x:60,y:20});const rotated=snapToRuler({x:12,y:90},{x:10,y:20,angle:90},5);assert(Math.abs(rotated.x-10)<1e-8);assert.equal(rotated.y,90);assert.deepEqual(snapToRuler({x:60,y:60},{x:10,y:20,angle:0},5),{x:60,y:60});
console.log('Passed: line endpoints snap to the rotated ruler only within the small attraction radius.');

const ruler={x:0,y:100,angle:0};const guided=startRulerGuide({x:100,y:94},ruler,12,4);assert(guided);assert.deepEqual(followRuler({x:200,y:130},guided),{x:200,y:98});assert.deepEqual(followRuler({x:900,y:300},guided),{x:400,y:98});
assert.equal(startRulerGuide({x:100,y:10},ruler,12,4),null);
const crossing=crossedRulerGuide({x:100,y:40},{x:100,y:200},ruler,4);assert(crossing);assert.equal(followRuler({x:100,y:200},crossing).y,98);
assert.equal(crossedRulerGuide({x:500,y:0},{x:500,y:300},ruler,4),null);
const bottom=startRulerGuide({x:100,y:148},ruler,12,4);assert(bottom);assert.equal(followRuler({x:180,y:110},bottom).y,148);
const vertical=startRulerGuide({x:104,y:150},{x:100,y:0,angle:90},12,4);assert(vertical);const resultPoint=followRuler({x:30,y:240},vertical);assert(Math.abs(resultPoint.x-102)<1e-8);assert(Math.abs(resultPoint.y-240)<1e-8);
console.log('Passed: pen locks to either ruler edge for the entire gesture, rotated edges retain stroke clearance, endpoints clamp, crossing strokes cannot pass through the ruler, and distant drawing stays free.');

const placement=imagePlacement(1600,800,{x:300,y:200},600,400);assert.equal(placement.w,600);assert.equal(placement.h,300);assert.equal(placement.x,0);assert.equal(placement.y,50);
const picture={id:'picture',kind:'image',x:20,y:20,w:100,h:100,width:0,color:'#000000',points:[],image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='};
assert.equal(erasePixels([picture],{x:40,y:40},{x:90,y:90},40)[0],picture);
const picPdf=await PDFDocument.load(await boardPdf([...sheets,picture,{...picture,id:'rotated-pic',x:520}],new Map([['doc',bytes]])));assert.equal(picPdf.getPageCount(),2);for(const p of picPdf.getPages())assert(p.node.Resources().get(PDFName.of('XObject')));
const standalone=await PDFDocument.load(await boardPdf([picture],new Map()));assert.equal(standalone.getPageCount(),1);assert(standalone.getPage(0).node.Resources().get(PDFName.of('XObject')));
assert.equal(cloneSelection([picture],[picture.id])[0].image,picture.image);
console.log('Passed: clipboard image placement preserves aspect ratio, copying retains image data, pixel eraser protects source images, and images embed into standalone and rotated PDF pages.');

const background={...picture,id:'background',x:0,y:0,w:300,h:300};
const writtenA=drawing('line',[{x:40,y:40},{x:60,y:60}],'#5946ff',3),writtenB=drawing('line',[{x:80,y:40},{x:100,y:60}],'#5946ff',3);
const scene=[sheets[0],background,writtenA,writtenB];
assert.equal(eraseObject([sheets[0],background],{x:50,y:50},30).length,2);
const erased=eraseObject(scene,{x:50,y:50},5);assert(erased.includes(background));assert(erased.includes(sheets[0]));assert(!erased.includes(writtenA));
const handwriting=inMarquee(scene,{x:30,y:30},{x:110,y:70});assert.deepEqual(handwriting,[writtenA.id,writtenB.id]);
assert.deepEqual(selectedWithSheets(scene,handwriting).map(i=>i.id),handwriting);
assert.equal(selectionDragId(scene,handwriting,{x:70,y:50},background.id),writtenA.id);
assert.equal(selectionDragId(scene,handwriting,{x:220,y:220},background.id),background.id);
assert(inMarquee(scene,{x:-1,y:-1},{x:301,y:301}).includes(background.id));
assert(!selectedWithSheets(scene,[sheets[0].id]).includes(background));
console.log('Passed: object eraser protects photos/PDF pages, marquee over handwriting excludes backgrounds, dragging between selected strokes keeps the background stationary, and full-image selection stays available.');

for(const kind of ['trapezoid','rightTrapezoidLeft','rightTrapezoidRight']){const outline=shapePoints(kind,{x:0,y:0},{x:160,y:100});assert.equal(outline[2].y,100);assert.equal(outline[3].y,100);assert(outline[1].x-outline[0].x<outline[2].x-outline[3].x);assert.equal(recognize(interpolate(outline))?.kind,kind);const noisy=interpolate(outline).map((p,n)=>({x:p.x+Math.sin(n)*.4,y:p.y+Math.cos(n)*.4}));assert.equal(recognize(noisy)?.kind,kind);}
const rotRect={...drawing('rect',[{x:20,y:30},{x:120,y:80}],'#5946ff',3),angle:90};const rotBounds=itemBounds(rotRect);assert(Math.abs(rotBounds.w-50)<1e-7);assert(Math.abs(rotBounds.h-100)<1e-7);
const localPoint={x:13,y:17},roundTrip=worldToItem(rotRect,itemToWorld(rotRect,localPoint));assert(Math.abs(roundTrip.x-localPoint.x)<1e-7);assert(Math.abs(roundTrip.y-localPoint.y)<1e-7);
const rotLine={...drawing('line',[{x:0,y:100},{x:200,y:100}],'#5946ff',4),angle:90};assert.equal(erasePixels([rotLine],{x:100,y:100},{x:100,y:100},10).length,2);assert.equal(eraseObject([rotLine],{x:100,y:100},10).length,0);
const fullScene=[sheets[0],background,writtenA,writtenB];const rotatedInk=rotateSelection(fullScene,[writtenA.id,writtenB.id],45,{x:70,y:50});assert.equal(rotatedInk[0],sheets[0]);assert.equal(rotatedInk[1],background);assert.equal(rotatedInk[2].angle,45);
const turnedPage=rotateSelection([sheets[0],writtenA],[sheets[0].id],30,{x:200,y:300});assert(inside(turnedPage[1],turnedPage[0]));const turnedPdf=await PDFDocument.load(await boardPdf(turnedPage,new Map([['doc',bytes]])));assert.equal(turnedPdf.getPageCount(),1);
const rotatedPicture={...picture,angle:35};assert.equal((await PDFDocument.load(await boardPdf([sheets[0],rotatedPicture],new Map([['doc',bytes]])))).getPageCount(),1);
const {detectOS}=await import('../platform.ts');assert.equal(detectOS('MacIntel'),'mac');assert.equal(detectOS('Win32'),'windows');assert.equal(detectOS('Linux x86_64'),'linux');assert.equal(detectOS('iPad'),'mac');assert.equal(detectOS('', 'Mozilla/5.0 (Macintosh; Intel Mac OS X)'),'mac');
console.log('Passed: three trapezoid tools and noisy hold recognition, inverse rotations and bounds, rotating groups leaves backgrounds fixed, rotated erasure/PDF export, and Mac/Windows/Linux detection.');
