import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeTags,validateTagsInput,filterAndSortReports,comparisonValues,buildComparison,comparisonDelta} from './report-utils.js';

test('tags are normalized, limited, unique and reject unsafe characters',()=>{
 assert.deepEqual(normalizeTags([' сезон ','СЕЗОН','новый товар','<script>']),['сезон','новый товар']);
 assert.equal(validateTagsInput('a,b,a').ok,false);
 assert.equal(validateTagsInput('тег'.repeat(9)).ok,false);
 assert.equal(validateTagsInput('лето, WB-2026').ok,true);
 assert.equal(validateTagsInput(Array(11).fill('x').join(',')).ok,false);
});

test('report filters combine query, market, tag, favorite and archive',()=>{
 const rows=[{id:'1',name:'Летний товар',market:'wb',tags:['лето'],favorite:true},{id:'2',name:'Зимний товар',market:'oz',tags:['зима']},{id:'3',name:'Архив',market:'wb',archived:true,tags:['лето']}];
 assert.deepEqual(filterAndSortReports(rows,{market:'wb',tag:'лето',favoriteOnly:true}).map(x=>x.id),['1']);
 assert.deepEqual(filterAndSortReports(rows,{showArchived:true}).map(x=>x.id),['3']);
});

test('comparison reads only saved result fields and missing metrics remain null',()=>{
 const values=comparisonValues({input:{price:100},result:{profit:25,margin:25}});
 assert.equal(values.price,100); assert.equal(values.profit,25); assert.equal(values.revenue,null); assert.equal(values.roi,null);
});

test('comparison marks best and worst, warns about mixed types and markets',()=>{
 const result=buildComparison([{type:'profit',market:'wb',input:{price:100},result:{profit:20,totalExpenses:80}},{type:'unit',market:'oz',input:{price:120},result:{profit:30,totalExpenses:90}}]);
 assert.equal(result.mixedTypes,true); assert.equal(result.mixedMarkets,true);
 const profit=result.rows.find(x=>x.key==='profit'); assert.equal(profit.best,30); assert.equal(profit.worst,20);
});

test('comparison deltas handle zero and missing denominators safely',()=>{
 assert.deepEqual(comparisonDelta(5,0),{absolute:5,percent:null});
 assert.deepEqual(comparisonDelta(null,2),{absolute:null,percent:null});
 assert.equal(comparisonDelta(15,10).percent,50);
});

test('unit comparison normalizes batch totals and break-even price prefers the lower value',()=>{
 const result=buildComparison([
  {type:'unit',market:'wb',input:{price:100,units:10},result:{revenuePerUnit:100,variableExpenses:70,totalNetProfit:300,minimumPrice:75}},
  {type:'profit',market:'wb',input:{price:100,units:10},result:{revenue:1000,totalExpenses:700,profit:300,breakEvenPrice:80}}
 ]);
 const byKey=Object.fromEntries(result.rows.map(row=>[row.key,row]));
 assert.deepEqual(byKey.revenue.values,[1000,1000]);
 assert.deepEqual(byKey.expenses.values,[700,700]);
 assert.equal(byKey.breakEvenPrice.best,75);
 assert.equal(byKey.breakEvenPrice.worst,80);
});
