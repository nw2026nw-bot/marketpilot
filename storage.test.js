import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBackup,saveReport,getReports,exportJSON,importJSON} from './storage.js';
function memoryStorage(){const map=new Map();return{getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),clear:()=>map.clear()}}

test('backup validation rejects malformed report IDs and marketplace values',()=>{
 assert.throws(()=>validateBackup({app:'MarketPilot',products:[],history:[],reports:[{id:'"><img src=x onerror=alert(1)>',market:'wb'}]}),/Некорректный ID/);
 assert.throws(()=>validateBackup({app:'MarketPilot',products:[],history:[],reports:[{id:'ok-id',market:'fake'}]}),/маркетплейс/);
});
test('report save, export and merge import preserve unique records',()=>{
 globalThis.localStorage=memoryStorage();
 const first=saveReport({name:'Первый',market:'wb',type:'profit',input:{},result:{profit:12}});
 assert.equal(getReports().length,1);
 const backup=JSON.parse(exportJSON());
 importJSON(backup,{merge:true});
 assert.equal(getReports().length,1);
 assert.equal(getReports()[0].id,first.id);
});

test('report metadata survives ordinary saves and old reports default safely',()=>{
 globalThis.localStorage=memoryStorage();
 const first=saveReport({name:'Tagged',market:'wb',type:'profit',input:{price:100},result:{profit:20},tags:['лето'],favorite:true,archived:true});
 const updated=saveReport({...first,name:'Renamed'});
 assert.deepEqual(updated.tags,['лето']); assert.equal(updated.favorite,true); assert.equal(updated.archived,true);
 const old=saveReport({name:'Old',market:'oz',type:'profit',input:{},result:{profit:1}});
 assert.deepEqual(old.tags,[]); assert.equal(old.favorite,false); assert.equal(old.archived,false);
});

test('backup import accepts old reports and sanitizes new report metadata',()=>{
 globalThis.localStorage=memoryStorage();
 const oldBackup={app:'MarketPilot',products:[],history:[],reports:[{id:'old-1',name:'Old',market:'wb'}]};
 assert.equal(validateBackup(oldBackup).reports[0].favorite,false);
 const newBackup={app:'MarketPilot',products:[],history:[],reports:[{id:'new-1',name:'New',market:'oz',tags:['лето','<bad>'],favorite:true,archived:true}]};
 const checked=validateBackup(newBackup).reports[0];
 assert.deepEqual(checked.tags,['лето']); assert.equal(checked.favorite,true); assert.equal(checked.archived,true);
 importJSON(newBackup,{merge:true}); assert.deepEqual(getReports()[0].tags,['лето']);
});

test('export round-trips tags, favorite and archive flags',()=>{
 globalThis.localStorage=memoryStorage();
 saveReport({name:'Metadata',market:'wb',type:'profit',input:{},result:{profit:7},tags:['важное'],favorite:true,archived:true});
 const backup=JSON.parse(exportJSON());
 assert.deepEqual(backup.reports[0].tags,['важное']); assert.equal(backup.reports[0].favorite,true); assert.equal(backup.reports[0].archived,true);
 globalThis.localStorage=memoryStorage(); importJSON(backup,{merge:false});
 assert.equal(getReports()[0].favorite,true); assert.equal(getReports()[0].archived,true);
});

test('saving calculation without metadata fields does not erase stored report metadata',()=>{
 globalThis.localStorage=memoryStorage();
 const first=saveReport({name:'Persistent',market:'wb',type:'profit',input:{},result:{profit:2},tags:['keep'],favorite:true,archived:false});
 const saved=saveReport({id:first.id,name:'Persistent updated',market:'wb',type:'profit',input:{},result:{profit:3}});
 assert.deepEqual(saved.tags,['keep']); assert.equal(saved.favorite,true); assert.equal(saved.archived,false);
});

test('storage write failures surface a readable error and do not claim success',()=>{
 globalThis.localStorage={getItem:()=>null,setItem:()=>{const error=new Error('quota');error.name='QuotaExceededError';throw error},removeItem:()=>{}};
 assert.throws(()=>saveReport({name:'No space',market:'wb',type:'profit',input:{},result:{}}),/Недостаточно места/);
});
