import {useState,useSyncExternalStore} from 'react';
const subscribe=(notify:()=>void)=>{const observer=new MutationObserver(notify);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});return()=>observer.disconnect();};
const isDark=()=>document.documentElement.dataset.theme==='dark';
export function useDrawingColor(){const dark=useSyncExternalStore(subscribe,isDark,()=>false),[chosen,setChosen]=useState<string|null>(null);return [chosen??(dark?'#FFFFFF':'#000000'),setChosen] as const;}
