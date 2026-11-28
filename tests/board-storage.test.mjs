import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import {saveBoard,readBoard} from '../board-storage.ts';
import {drawing} from '../board-model.ts';
import {PDFDocument} from 'pdf-lib';
import {boardPdf} from '../board-pdf.ts';
assert.equal(await readBoard(),undefined);
const doc=await PDFDocument.create();doc.addPage([400,600]).drawText('Local PDF');const bytes=await doc.save();
const sheet={id:'page',kind:'page',x:0,y:0,w:400,h:600,width:0,color:'#000000',points:[],source:'original',pageIndex:0,transform:[1,0,0,-1,0,600],image:'data:image/png;base64,sample'};
const ink=drawing('line',[{x:20,y:30},{x:80,y:100}],'#5946ff',3),snapshot={version:1,items:[sheet,ink],sources:[['original',bytes]],view:{x:24,y:40,z:.7}};
await saveBoard(snapshot);
const loaded=await readBoard();assert.deepEqual(loaded,snapshot);assert.notEqual(loaded.items,snapshot.items);assert.deepEqual(loaded.sources[0][1],bytes);
assert.equal((await PDFDocument.load(await boardPdf(loaded.items,new Map(loaded.sources)))).getPageCount(),1);
await saveBoard({...snapshot,items:[],sources:[]});assert.deepEqual((await readBoard()).items,[]);assert.equal((await readBoard()).sources.length,0);
console.log('Passed: local IndexedDB restores pages, image previews, source PDF bytes, annotations and viewport; restored document exports and cleared boards stay cleared.');

const picture={id:'pic',kind:'image',x:20,y:30,w:100,h:80,width:0,color:'#000000',points:[],image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='};
await saveBoard({...snapshot,items:[sheet,picture,ink]});const withImage=await readBoard();assert.deepEqual(withImage.items[1],picture);assert.equal((await PDFDocument.load(await boardPdf(withImage.items,new Map(withImage.sources)))).getPageCount(),1);
console.log('Passed: pasted image data survives local restoration and exports with the original PDF and annotations.');
