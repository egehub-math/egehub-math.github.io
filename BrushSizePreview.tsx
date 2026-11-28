import React,{useEffect,useRef,useState} from 'react';
type PreviewKind='brush'|'eraser';
export function useBrushPreview(){
 const [kind,setKind]=useState<PreviewKind|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stopTimer=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;};
 const show=(next:PreviewKind)=>{stopTimer();setKind(next);};
 const finish=()=>{stopTimer();timer.current=setTimeout(()=>setKind(null),850);};
 const hide=()=>{stopTimer();setKind(null);};
 useEffect(()=>()=>stopTimer(),[]);
 return {kind,show,finish,hide};
}
export function BrushSizePreview({kind,radius,screenRadius=radius,color='#5946ff'}:{kind:PreviewKind|null,radius:number,screenRadius?:number,color?:string}){
 if(!kind)return null;
 const size=Math.max(130,screenRadius*2+26),ink=kind==='eraser'?'var(--focus)':color;
 return <div className="brushSizePreview" aria-hidden="true"><div className="brushSizePreviewDisc" style={{width:size,height:size}}><svg width={size} height={size} style={{overflow:'visible'}}><path d={`M${size/2-6} ${size/2}h12M${size/2} ${size/2-6}v12`} stroke="currentColor" opacity=".45"/><circle cx={size/2} cy={size/2} r={screenRadius} fill={ink} fillOpacity={kind==='eraser'?.10:.55} stroke={ink} strokeWidth="1"/><path d={`M${size/2} ${size/2}h${screenRadius}`} stroke={ink} strokeWidth="1" strokeDasharray="3 2"/></svg></div><span style={{top:`calc(50% + ${size/2+10}px)`}}>{kind==='eraser'?'Ластик':'Кисть'} · радиус {radius.toLocaleString('ru-RU',{maximumFractionDigits:2})}</span></div>;
}
