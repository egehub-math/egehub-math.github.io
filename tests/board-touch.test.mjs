import assert from 'node:assert/strict';
import {beginBoardPinch,moveBoardPinch,initialPdfView,createBoardTouchNavigation} from '../board-touch.ts';
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const view={x:70,y:-130,z:.6},a={x:200,y:200},b={x:400,y:200},start=beginBoardPinch(view,a,b),zoomed=moveBoardPinch(start,{x:100,y:220},{x:500,y:220});near(zoomed.z,1.2);near((300-zoomed.x)/zoomed.z,start.anchor.x);near((220-zoomed.y)/zoomed.z,start.anchor.y);
const translated=moveBoardPinch(start,{x:230,y:170},{x:430,y:170});near(translated.z,view.z);near(translated.x,view.x+30);near(translated.y,view.y-30);
for(const distance of [1e-7,1e7]){const v=moveBoardPinch(start,{x:0,y:0},{x:distance,y:0});assert(v.z>=.03&&v.z<=5);}
for(const viewport of [{width:1200,height:620},{width:700,height:950},{width:350,height:500}]){const page={x:650,y:930,w:595,h:842},first=initialPdfView(page,viewport);assert(first.z>.4);near(first.x+page.x*first.z,(viewport.width-page.w*first.z)/2);near(first.y+page.y*first.z,(viewport.height-page.h*first.z)/2);assert(page.w*first.z<=viewport.width-47.9);assert(page.h*first.z<=viewport.height-47.9);}
let v={...view},ink=['saved'],history=['old'],snapshot,captures=0,rollbacks=0,finishes=0;
const controller=createBoardTouchNavigation({view:()=>v,change:next=>v=next,capture:()=>{captures++;snapshot={ink:[...ink],history:[...history]};},rollback:()=>{rollbacks++;ink=[...snapshot.ink];history=[...snapshot.history];},finish:()=>{finishes++;}});
assert.equal(controller.down(1,a),false);ink.push('accidental stroke');history.push('provisional undo');assert.equal(controller.move(1,{x:210,y:205}),false);assert.equal(controller.down(2,b),true);assert.deepEqual(ink,['saved']);assert.deepEqual(history,['old']);assert.equal(rollbacks,1);
assert.equal(controller.move(2,{x:600,y:200}),true);assert(v.z>view.z);assert.equal(controller.up(1),true);assert.equal(controller.move(2,{x:610,y:205}),true);assert.equal(controller.up(2),true);assert.equal(controller.size,0);assert.equal(controller.move(2,b),false);assert.equal(finishes,1);
assert.equal(controller.down(3,a),false);assert.equal(controller.up(3),false);assert.equal(captures,2);
controller.down(4,a);controller.down(5,b);controller.down(6,{x:450,y:300});controller.up(4);const before={...v};controller.move(5,b);near(v.z,before.z);near(v.x,before.x);near(v.y,before.y);controller.cancel();assert.equal(controller.size,0);
console.log('Passed: pinch anchor and limits, two-finger pan, readable first-page fitting independent of PDF length, provisional ink/history rollback, finger release suppression, third-finger rebasing and cancel.');
