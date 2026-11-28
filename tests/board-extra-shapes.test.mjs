import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {extraShapes} from '../board-extra-shapes.ts';
import {shapePoints,drawing,eraseObject,erasePixels,worldOutline,rotateSelection} from '../board-model.ts';
import {boardPdf} from '../board-pdf.ts';
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const [kind] of extraShapes){
 for(const [a,b] of [[{x:10,y:20},{x:210,y:140}],[{x:210,y:140},{x:10,y:20}]]){
  const points=shapePoints(kind,a,b);assert(points.length>=5);assert(points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));if(kind!=='arc')assert.deepEqual(points[0],points.at(-1));
  if(['pentagon','hexagon','octagon'].includes(kind)){const lengths=points.slice(1).map((p,n)=>Math.hypot(p.x-points[n].x,p.y-points[n].y));lengths.forEach(n=>near(n,lengths[0]));}
  if(['arc','semicircle'].includes(kind)){const center={x:(points[0].x+points[64].x)/2,y:points[0].y},radius=Math.abs(points[0].x-center.x);points.forEach(p=>near(Math.hypot(p.x-center.x,p.y-center.y),radius));}
  const item=drawing(kind,points,'#123456',2);const rotated=rotateSelection([item],[item.id],30,{x:item.x+item.w/2,y:item.y+item.h/2})[0];assert.equal(worldOutline(rotated).length,points.length);
  const first=worldOutline(item)[0];assert.equal(eraseObject([item],first,4).length,0);assert.notDeepEqual(erasePixels([item],{x:first.x-2,y:first.y},{x:first.x+2,y:first.y},4),[item]);
 }
}
const items=extraShapes.map(([kind],n)=>drawing(kind,shapePoints(kind,{x:n%3*130,y:Math.floor(n/3)*140},{x:n%3*130+100,y:Math.floor(n/3)*140+100}),'#123456',2));
const pdf=await PDFDocument.load(await boardPdf(items,new Map()));assert(pdf.getPageCount()>=1);
console.log('Passed: nine new shapes, reverse drags, regular polygon lengths, circular arcs, rotation, both erasers and PDF export.');
