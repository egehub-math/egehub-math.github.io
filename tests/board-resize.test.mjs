import assert from 'node:assert/strict';
import {beginResize,resizeSelection} from '../board-resize.ts';
import {drawing,shapePoints,itemCorners,rotatePoint} from '../board-model.ts';
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const angle of [0,35,90,-70])for(let corner=0;corner<4;corner++){
 const item={...drawing('ellipse',[{x:20,y:30},{x:140,y:90}],'#123456',3),angle};const snapshot=JSON.stringify(item),corners=itemCorners(item),start=corners[corner],fixed=corners[(corner+2)%4],session=beginResize([item],[item.id],corner,start);
 const local={x:(corner===1||corner===2?1:-1)*60,y:(corner>=2?1:-1)*30},delta=rotatePoint(local,{x:0,y:0},angle),pointer={x:start.x+delta.x,y:start.y+delta.y};
 const [changed]=resizeSelection([item],session,pointer);const actual=itemCorners(changed)[(corner+2)%4];near(actual.x,fixed.x);near(actual.y,fixed.y);near(changed.w,180);near(changed.h,90);assert.equal(changed.angle,angle);assert.equal(changed.color,item.color);assert.equal(JSON.stringify(item),snapshot);
 const [locked]=resizeSelection([item],session,{x:pointer.x+17,y:pointer.y-6},true);near(locked.w/locked.h,item.w/item.h);
 const [tiny]=resizeSelection([item],session,{x:start.x-delta.x*100,y:start.y-delta.y*100});assert(tiny.w>=1&&tiny.h>=1);
}
const a=drawing('pentagon',shapePoints('pentagon',{x:0,y:0},{x:100,y:100}),'#000000',2),b={...drawing('rect',[{x:180,y:0},{x:240,y:80}],'#000000',2),angle:30},unselected=drawing('line',[{x:500,y:0},{x:550,y:50}],'#ff0000',3);
const session=beginResize([a,b,unselected],[a.id,b.id],2,{x:250,y:100});const resized=resizeSelection([a,b,unselected],session,{x:370,y:150});near(resized[0].w/a.w,resized[0].h/a.h);near(resized[1].w/b.w,resized[0].w/a.w);assert.equal(resized[1].angle,30);assert.equal(resized[2],unselected);
const page={...a,kind:'page'};assert.equal(beginResize([page],[page.id],0,{x:0,y:0}),null);
console.log('Passed: four resize corners at four rotations, fixed opposite anchor, Shift proportions, minimum size, unmodified source data, group scaling and PDF protection.');
