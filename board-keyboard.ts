export function isBoardSelectAll(event:{code:string,ctrlKey:boolean,metaKey:boolean,altKey:boolean,target:EventTarget|null}){
 const target=event.target as Element|null;
 return (event.ctrlKey||event.metaKey)&&!event.altKey&&event.code==='KeyA'&&!(target&&'closest' in target&&target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'));
}
