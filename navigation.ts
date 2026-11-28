export type LaboratoryPage='board'|'stereo'|'graphs'|'plane';
export const pagePaths:Record<LaboratoryPage,string>={board:'/board',stereo:'/stereometry',graphs:'/functions',plane:'/planimetry'};
export const pageTitles:Record<LaboratoryPage,string>={board:'Доска для рисования',stereo:'Стереометрия · ЕГЭ №3 и №14',graphs:'Графики функций · ЕГЭ №11',plane:'Планиметрия · ЕГЭ №1 и №17'};
export const pageHref=(page:LaboratoryPage)=>'#'+pagePaths[page];
export function pageFromHash(hash:string):LaboratoryPage{const path=hash.replace(/^#/, '').replace(/\/$/,'');const found=(Object.keys(pagePaths) as LaboratoryPage[]).find(page=>pagePaths[page]===path);return found??({stereo:'stereo',graphs:'graphs',plane:'plane',board:'board'} as Record<string,LaboratoryPage>)[path.replace(/^\//,'')]??'board';}
