// MarketPilot financial engine. All monetary outputs are rounded to kopecks.
export const money = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
export const safeDivide = (a, b) => Number.isFinite(Number(a)) && Number(b) !== 0 ? Number(a) / Number(b) : 0;
const n = value => Math.max(0, Number(value) || 0);

export function calculateProfit(i = {}) {
  const units = n(i.units), price = n(i.price), cost = n(i.cost);
  const revenue = money(price * units), purchase = money(cost * units);
  const commission = money(revenue * n(i.commissionPct) / 100);
  const logistics = money(n(i.logistics) * units), storage = money(n(i.storage) * units);
  const acceptance = money(n(i.acceptance) * units), reverse = money(n(i.reverse) * units);
  const packaging = money(n(i.packaging) * units), returns = money(n(i.returns) * units);
  const other = money(n(i.other));
  const ad = i.adMode === 'budget' ? money(n(i.adBudget)) : money(n(i.adPerSale) * units);
  const beforeTax = revenue - purchase - commission - logistics - storage - acceptance - reverse - packaging - returns - other - ad;
  const taxRate = n(i.taxPct) / 100;
  const taxBase = i.taxBase === 'revenue' ? revenue : i.taxBase === 'profit' ? Math.max(0, beforeTax) : i.taxBase === 'manual' ? n(i.taxableAmount) : 0;
  const taxes = money(taxBase * taxRate);
  const totalExpenses = money(purchase + commission + logistics + storage + acceptance + reverse + packaging + returns + other + ad + taxes);
  const profit = money(revenue - totalExpenses);
  const variablePerUnit = cost + n(i.logistics) + n(i.storage) + n(i.acceptance) + n(i.reverse) + n(i.packaging) + n(i.returns) + (i.adMode === 'budget' ? 0 : n(i.adPerSale));
  const fixedTotal = n(i.other) + (i.adMode === 'budget' ? n(i.adBudget) : 0) + (i.taxBase === 'manual' ? taxes : 0);
  const denominator = 1 - n(i.commissionPct) / 100 - (i.taxBase === 'revenue' ? taxRate : 0);
  const breakEvenPrice = denominator > 0 ? money((variablePerUnit + safeDivide(fixedTotal, Math.max(units, 1))) / denominator) : null;
  return { revenue, purchase, commission, logistics, storage, acceptance, reverse, packaging, returns, other, ad, taxes, totalExpenses, profit,
    profitPerUnit: money(safeDivide(profit, units)), margin: money(100 * safeDivide(profit, revenue)), markup: money(100 * safeDivide(profit, purchase)),
    roi: money(100 * safeDivide(profit, totalExpenses)), breakEvenPrice,
    expenseItems: [['Закупка',purchase],['Комиссия',commission],['Логистика',logistics],['Хранение',storage],['Приёмка',acceptance],['Обратная логистика',reverse],['Реклама',ad],['Налоги',taxes],['Упаковка',packaging],['Прочее',other]].filter(x => x[1] > 0) };
}

export function calculateUnitEconomics(i = {}) {
  const units = n(i.units);
  if (!units) return { ...calculateProfit({ ...i, units: 0, other: 0, adBudget: 0, adPerSale: 0 }), revenuePerUnit:n(i.price), variableExpenses:0, marketplaceExpenses:0, advertisingExpenses:0, totalNetProfit:0, netProfitPerUnit:0, minimumPrice:null };
  const unit = calculateProfit({ ...i, units:1, other:n(i.other)/units, adMode:'per', adPerSale:n(i.advertising) });
  const total = calculateProfit({ ...i, adMode:'per', adPerSale:n(i.advertising) });
  return { ...unit, revenuePerUnit:n(i.price), variableExpenses:unit.totalExpenses, marketplaceExpenses:money(unit.commission+unit.logistics+unit.storage+unit.acceptance+unit.reverse), advertisingExpenses:unit.ad, totalNetProfit:total.profit, netProfitPerUnit:unit.profit, minimumPrice:unit.breakEvenPrice };
}
export function calculateCommission({price=0,commissionPct=0,additionalFees=0,units=1}={}) {
  const revenue=money(n(price)*n(units)), commission=money(revenue*n(commissionPct)/100), fees=money(n(additionalFees)*n(units));
  return {revenue,commissionPerUnit:money(n(price)*n(commissionPct)/100),totalCommission:commission,additionalFees:fees,commissionRate:money(100*safeDivide(commission,revenue)),effectiveRate:money(100*safeDivide(commission+fees,revenue)),revenueAfterCommission:money(revenue-commission-fees)};
}
export function calculateLogistics({units=1,delivery=0,storage=0,acceptance=0,reverse=0,additional=0,revenue=0}={}) {
  const u=n(units), deliveryTotal=money(n(delivery)*u), storageTotal=money(n(storage)*u), acceptanceTotal=money(n(acceptance)*u), reverseTotal=money(n(reverse)*u), additionalTotal=money(n(additional));
  const total=money(deliveryTotal+storageTotal+acceptanceTotal+reverseTotal+additionalTotal);
  return {deliveryPerUnit:n(delivery),deliveryTotal,storageTotal,acceptanceTotal,reverseTotal,additionalTotal,total,averagePerSale:money(safeDivide(total,u)),revenuePct:money(100*safeDivide(total,n(revenue)))};
}
export function calculateMargin({price=0,cost=0,commissionPct=0,commission=0,logistics=0,advertising=0,taxes=0,packaging=0,other=0,targetMargin=20}={}) {
  const commissionRate=n(commissionPct)/100;
  const commissionCost=money(n(price)*commissionRate + n(commission));
  const expenses=money(n(cost)+commissionCost+n(logistics)+n(advertising)+n(taxes)+n(packaging)+n(other));
  const grossProfit=money(n(price)-n(cost)), netProfit=money(n(price)-expenses);
  const margin=money(100*safeDivide(netProfit,n(price))), markup=money(100*safeDivide(netProfit,n(cost)));
  const target=n(targetMargin), denominator=1-target/100-commissionRate;
  const fixed=n(cost)+n(logistics)+n(advertising)+n(taxes)+n(packaging)+n(other)+n(commission);
  const recommendedPrice=target>=100 || denominator<=0 ? null : money(fixed/denominator);
  const breakEvenDenominator=1-commissionRate;
  return {grossProfit,netProfit,margin,markup,totalExpenses:expenses,breakEvenPrice:breakEvenDenominator>0?money(fixed/breakEvenDenominator):null,recommendedPrice,targetMargin:target,commissionCost};
}
export function calculateAds({impressions=0,clicks=0,spend=0,orders=0,revenue=0}={}) {return {ctr:money(100*safeDivide(clicks,impressions)),cpc:money(safeDivide(spend,clicks)),cpa:money(safeDivide(spend,orders)),roas:money(safeDivide(revenue,spend)),acos:money(100*safeDivide(spend,revenue)),profitAfterAds:money(revenue-spend)};}
export function calculateBreakEven({fixed=0,variable=0,price=0,rate=0}={}) {const denominator=1-n(rate)/100-safeDivide(n(variable),n(price));return denominator>0?money(n(fixed)/denominator):null;}
