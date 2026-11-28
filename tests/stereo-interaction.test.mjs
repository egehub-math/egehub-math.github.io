import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {pickSectionPoint,panStereoCamera} from '../stereo-interaction.ts';
import {pageFromHash,pageHref} from '../navigation.ts';
import {isBoardSelectAll} from '../board-keyboard.ts';
const viewport={width:800,height:600};
const camera=new T.PerspectiveCamera(38,4/3,.1,500);
const vertices=[new T.Vector3(-2,-2,0),new T.Vector3(2,-2,-2),new T.Vector3(0,2,0)];
const edges=['0,1','1,2','0,2'];
const screen=p=>{const q=p.clone().project(camera);return {x:(q.x+1)*400,y:(1-q.y)*300};};
for(const distance of [8,16,40]){
 camera.position.set(distance*.3,distance*.2,distance);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 for(let i=0;i<vertices.length;i++){
  const p=screen(vertices[i]);const pick=pickSectionPoint(camera,vertices,edges,{x:p.x+4,y:p.y-3},viewport);
  assert.equal(pick.vertex,i);assert([0,1].includes(pick.t));
  const [a,b]=pick.edge.split(',').map(Number);assert(vertices[a].clone().lerp(vertices[b],pick.t).distanceTo(vertices[i])<1e-12);
 }
 const point=vertices[0].clone().lerp(vertices[1],.4),pick=pickSectionPoint(camera,vertices,edges,screen(point),viewport);
 assert.equal(pick.edge,'0,1');assert(Math.abs(pick.t-.4)<1e-10);
 const target=new T.Vector3(),distanceBefore=camera.position.distanceTo(target),reference=target.clone(),before=screen(reference);
 panStereoCamera(camera,target,37,-65,600);const after=screen(reference);
 assert(Math.abs(after.x-before.x-37)<1e-7);assert(Math.abs(after.y-before.y+65)<1e-7);assert(Math.abs(camera.position.distanceTo(target)-distanceBefore)<1e-10);
}
assert.equal(pickSectionPoint(camera,vertices,edges,{x:-1000,y:-1000},viewport),null);
assert.equal(pageFromHash(''),'board');for(const page of ['board','stereo','graphs','plane'])assert.equal(pageFromHash(pageHref(page)),page);
assert.equal(pageFromHash('#/stereo'),'stereo');assert.equal(pageFromHash('#/unknown'),'board');
const dom=new Window();dom.document.body.innerHTML='<input/><div contenteditable="true"><span></span></div><svg></svg>';
const event={code:'KeyA',ctrlKey:true,metaKey:false,altKey:false,target:dom.document.querySelector('svg')};
assert(isBoardSelectAll(event));assert(isBoardSelectAll({...event,ctrlKey:false,metaKey:true}));
assert(!isBoardSelectAll({...event,ctrlKey:false}));assert(!isBoardSelectAll({...event,target:dom.document.querySelector('input')}));assert(!isBoardSelectAll({...event,target:dom.document.querySelector('span')}));assert(!isBoardSelectAll({...event,altKey:true}));
await dom.happyDOM.close();console.log('Stereo vertex snapping, camera panning, routes and board Select All passed');
