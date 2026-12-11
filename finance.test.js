import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateProfit,calculateAds,calculateBreakEven,safeDivide,calculateUnitEconomics,calculateCommission,calculateLogistics,calculateMargin} from './finance.js';

test('profit calculation includes commission, logistics and unit costs',()=>{
 const r=calculateProfit({price:1000,cost:400,units:2,commissionPct:10,logistics:50,storage:0,acceptance:0,reverse:0,adMode:'per',adPerSale:20,packaging:0,returns:0,other:0,taxPct:0,taxBase:'revenue'});
 assert.equal(r.revenue,2000); assert.equal(r.purchase,800); assert.equal(r.commission,200); assert.equal(r.logistics,100); assert.equal(r.ad,40); assert.equal(r.profit,860); assert.equal(r.profitPerUnit,430);
});
test('budget advertising is counted once',()=>{
 const r=calculateProfit({price:1000,cost:400,units:2,commissionPct:0,logistics:0,adMode:'budget',adBudget:100,taxPct:0,taxBase:'revenue'});
 assert.equal(r.profit,1100);
});
test('zero denominators are safe',()=>{assert.equal(safeDivide(5,0),0);const r=calculateProfit({price:0,cost:0,units:0});assert.equal(r.margin,0);assert.equal(r.roi,0)});
test('ad metrics are calculated correctly',()=>{const r=calculateAds({impressions:1000,clicks:100,spend:200,orders:10,revenue:1000});assert.equal(r.ctr,10);assert.equal(r.cpc,2);assert.equal(r.cpa,20);assert.equal(r.roas,5);assert.equal(r.acos,20)});

test('break-even price accounts for commission and fixed advertising once',()=>{const r=calculateProfit({price:1000,cost:400,units:2,commissionPct:10,logistics:50,adMode:'budget',adBudget:100,taxPct:0,taxBase:'revenue'});assert.equal(r.breakEvenPrice,555.56)});
test('standalone break-even helper handles contribution margin',()=>{assert.equal(calculateBreakEven({fixed:1000,variable:40,price:100,rate:10}),2000)});

test('unit economics returns unit and batch profit',()=>{const r=calculateUnitEconomics({price:1000,cost:400,units:2,commissionPct:10,logistics:50,advertising:20,taxPct:0});assert.equal(r.netProfitPerUnit,430);assert.equal(r.totalNetProfit,860)});
test('commission and logistics calculators handle totals',()=>{const c=calculateCommission({price:1000,commissionPct:10,additionalFees:5,units:2});assert.equal(c.totalCommission,200);assert.equal(c.effectiveRate,10.5);const l=calculateLogistics({units:2,delivery:50,storage:10,revenue:2000});assert.equal(l.total,120);assert.equal(l.averagePerSale,60)});
test('margin and markup are distinct and target price is computed',()=>{const r=calculateMargin({price:100,cost:50,targetMargin:25});assert.equal(r.margin,50);assert.equal(r.markup,100);assert.equal(r.recommendedPrice,66.67)});

test('profit tax base and manual tax base are applied correctly',()=>{
 const p=calculateProfit({price:1000,cost:500,units:1,commissionPct:10,taxPct:20,taxBase:'profit'});
 assert.equal(p.taxes,80); assert.equal(p.profit,320); assert.equal(p.breakEvenPrice,555.56);
 const m=calculateProfit({price:1000,cost:500,units:1,taxPct:10,taxBase:'manual',taxableAmount:100});
 assert.equal(m.taxes,10); assert.equal(m.profit,490); assert.equal(m.breakEvenPrice,510);
});
test('break-even price is impossible when percentage deductions consume all revenue',()=>{
 const r=calculateProfit({price:100,cost:10,units:1,commissionPct:100,taxPct:0,taxBase:'revenue'});
 assert.equal(r.breakEvenPrice,null);
});
test('unit economics does not invent one unit when quantity is zero',()=>{
 const r=calculateUnitEconomics({price:100,cost:50,units:0,other:100});
 assert.equal(r.totalNetProfit,0); assert.equal(r.netProfitPerUnit,0); assert.equal(r.variableExpenses,0);
});
test('margin uses percentage commission when solving for target price',()=>{
 const r=calculateMargin({price:100,cost:50,commissionPct:10,targetMargin:25});
 assert.equal(r.netProfit,40); assert.equal(r.margin,40); assert.equal(r.markup,80); assert.equal(r.recommendedPrice,76.92);
 assert.equal(calculateMargin({cost:50,commissionPct:100,targetMargin:20}).recommendedPrice,null);
});
