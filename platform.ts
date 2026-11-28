export type OperatingSystem='mac'|'windows'|'linux'|'other';
export function detectOS(platform:string,userAgent='',touchPoints=0):OperatingSystem{const value=platform+' '+userAgent;if(/mac|iphone|ipad|ipod/i.test(value)||(/MacIntel/i.test(platform)&&touchPoints>1))return 'mac';if(/win/i.test(value))return 'windows';if(/linux|android/i.test(value))return 'linux';return 'other';}
const browser=typeof navigator==='undefined'?null:navigator;
export const operatingSystem=browser?detectOS((browser as Navigator&{userAgentData?:{platform:string}}).userAgentData?.platform||browser.platform,browser.userAgent,browser.maxTouchPoints):'other';
export const modifierKey=operatingSystem==='mac'?'Cmd':'Ctrl';
export const shortcut=(key:string)=>`${modifierKey}+${key}`;
