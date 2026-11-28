import assert from 'node:assert/strict';
import React,{act} from 'react';
import {Window} from 'happy-dom';
import {lightTheme,darkTheme,applyTheme} from '../theme.ts';
import {useDrawingColor} from '../useDrawingColor.ts';
const dom=new Window();for(const key of ['window','document','navigator','HTMLElement','MutationObserver'])Object.defineProperty(globalThis,key,{configurable:true,value:key==='window'?dom:dom[key]});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {createRoot}=await import('react-dom/client');document.body.innerHTML='<div id="root"></div>';const root=createRoot(document.querySelector('#root'));let choose;
function Probe(){const [color,setColor]=useDrawingColor();choose=setColor;return React.createElement('output',null,color);}
const color=()=>document.querySelector('output').textContent;
try{
 applyTheme(false);await act(async()=>root.render(React.createElement(Probe)));assert.equal(color(),'#000000');assert.equal(document.documentElement.style.getPropertyValue('--canvas'),'#FCFDFF');
 await act(async()=>{applyTheme(true);await new Promise(r=>setTimeout(r,0));});assert.equal(color(),'#FFFFFF');assert.equal(document.documentElement.style.getPropertyValue('--canvas'),'#1F1F1F');assert.equal(document.documentElement.style.getPropertyValue('--focus'),'#ECA3A7');
 await act(async()=>choose('#2468AC'));await act(async()=>{applyTheme(false);await new Promise(r=>setTimeout(r,0));});assert.equal(color(),'#2468AC');await act(async()=>{applyTheme(true);await new Promise(r=>setTimeout(r,0));});assert.equal(color(),'#2468AC');
 const luminance=hex=>{const [r,g,b]=hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
 const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const theme of [lightTheme,darkTheme]){assert(contrast(theme.ink,theme.canvas)>=7);assert(contrast(theme.muted,theme.canvas)>=4.5);assert(contrast(theme.onAccent,theme.accent)>=4.5);assert(contrast(theme.focus,theme.surface)>=3);}
 console.log('Passed: black/white default ink, manual color persists across theme changes, exact canvas/focus tokens and readable contrast in both themes.');
}finally{await act(async()=>root.unmount());await dom.happyDOM.close();}
