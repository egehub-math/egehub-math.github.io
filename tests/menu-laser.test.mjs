import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {transpileModule,ModuleKind,ScriptTarget,JsxEmit} from 'typescript';
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import React,{act} from 'react';
import {liveLaserPoints,paintLaser} from '../laser-trail.ts';
const dom=new Window({url:'http://localhost:5173'});
for(const key of ['window','document','navigator','HTMLElement','Element'])Object.defineProperty(globalThis,key,{configurable:true,value:key==='window'?dom:dom[key]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const file=resolve('tests',`.menu-${process.pid}.mjs`);let root;
try{
 let code=transpileModule(await readFile('AppMenu.tsx','utf8'),{compilerOptions:{module:ModuleKind.ESNext,target:ScriptTarget.ES2022,jsx:JsxEmit.ReactJSX}}).outputText.replace(/(['"])\.\/navigation\1/g,"'../navigation.ts'");await writeFile(file,code);
 const {AppMenu}=await import(pathToFileURL(file).href),{createRoot}=await import('react-dom/client');
 document.body.innerHTML='<div id="root"></div>';root=createRoot(document.querySelector('#root'));let selected,themeChanges=0;
 await act(async()=>root.render(React.createElement(AppMenu,{page:'board',dark:false,onPage:p=>selected=p,onTheme:()=>themeChanges++})));
 const click=async el=>act(async()=>el.dispatchEvent(new dom.MouseEvent('click',{bubbles:true})));
 await click(document.querySelector('.appMenuButton'));
 assert.equal(document.querySelector('.appMenuButton').getAttribute('aria-expanded'),'true');assert.equal(document.querySelector('.appMenuBackdrop').parentElement,document.body);assert.equal(document.querySelectorAll('.appMenuPanel nav a').length,4);
 await click(document.querySelector('.appMenuTheme'));assert.equal(themeChanges,1);
 await click(document.querySelector('a[href="#/functions"]'));assert.equal(selected,'graphs');assert.equal(document.querySelector('.appMenuPanel'),null);
 await click(document.querySelector('.appMenuButton'));await act(async()=>window.dispatchEvent(new dom.KeyboardEvent('keydown',{code:'Escape',bubbles:true})));assert.equal(document.querySelector('.appMenuPanel'),null);assert.equal(document.activeElement,document.querySelector('.appMenuButton'));
 await click(document.querySelector('.appMenuButton'));await act(async()=>document.querySelector('.appMenuBackdrop').dispatchEvent(new dom.PointerEvent('pointerdown',{bubbles:true})));assert.equal(document.querySelector('.appMenuPanel'),null);
 const points=[{x:0,y:0,time:0},{x:1,y:2,time:1700},{x:4,y:5,time:1720}];assert.equal(liveLaserPoints(points,1800).length,2);assert.equal(liveLaserPoints(points,3400).length,0);
 let strokes=0,dots=0;const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++},arc(){dots++},fill(){}};paintLaser(ctx,liveLaserPoints(points,1800),1800);assert.equal(strokes,1);assert.equal(dots,1);
 console.log('Passed: menu portal, navigation/theme, Escape/outside close, focus restoration; laser fades and never becomes saved ink.');
}finally{if(root)await act(async()=>root.unmount());await unlink(file).catch(()=>{});await dom.happyDOM.close();}
