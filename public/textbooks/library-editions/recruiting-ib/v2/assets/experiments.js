/* All figures use the teaching cases and the periods stated in their chapters. */
(() => {
"use strict";
const node = document.querySelector('[data-lab]');
if (!node) return;
const fmt = v => new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Math.abs(v)<1e-8?0:v).replace('-','−');
const pct = f => fmt(100*f)+'%';
const mult = x => fmt(x)+'×';
const offer = ev => (ev-57<294?(ev-57)/21:(ev-57+28)/23);
const pv = (flows,r) => flows.reduce((a,f,i)=>a+f/(1+r)**(i+1),0);
const par = (n,c,r)=>pv(Array.from({length:n},(_,j)=>c+(j===n-1?100:0)),r);
const labs = {
1:['Should Cedar buy the line?','Five equal year-end receipts. The opening investment is 30. Try a lower order volume. Ground all amounts in USD millions.',
 [['Annual cash',8,4,12,.1],['Required return (%)',10,0,25,.5]],(c,k)=>{
 const factor=pv([1,1,1,1,1],k/100),x=c*factor-30;
 return [['PV of receipts',x+30],['Net present value',x],['Annual cash to break even',30/factor],x>=0?'The modeled cash covers the investment at this hurdle. What happens if the last order disappears?':'The receipts fall short at this return. Financing the machine does not by itself raise the project’s operating cash.'];}],
2:['Profit while waiting for cash','Cedar delivered the full 100 order. The inventory cost 60 in cash. Tax of 10 is paid immediately. Figures in USD millions.',
 [['Invoice collected (%)',0,0,100,1]],x=>[['Net income',30],['Receivable',100-x],['Operating cash',x-70],x<70?'The sale earned a profit, but collections have yet to cover the inventory and tax payments.':'Cash receipts now cover the 70 spent. Collecting the rest changes cash and receivables, leaving profit at 30.']],
3:['How late can customers pay?','Cedar has 360 of annual sales on a 360-day basis. All spending stays fixed. The cash minimum is 12.5. Figures in USD millions.',
 [['Collection days',45,20,90,1],['Dividend',8,0,16,1]],(days,div)=>{
 const cash=25.5-(days-45)-(div-8),gap=cash-12.5;
 return [['Receivables',days],['Closing cash before funding',cash],['Headroom',gap],gap>=0?'The year-end balance covers the minimum. A weekly schedule could still reveal a shortfall.':'Cedar needs '+fmt(-gap)+' more to preserve the minimum. A negative cash forecast indicates an unmet funding need.'];}],
4:['Separate spending from asset sales','Recreate the 2025 PepsiCo bridge, then change one component. Operating cash is 12,087. Prior company-defined FCF was 7,531. USD millions.',
 [['Capital spending',4415,3000,6000,1],['Property sales',528,0,1000,1]],(cap,sale)=>{
 const fc=12087-cap+sale;
 return [['Cash less capex',12087-cap],['FCF including sales',fc],['Change from 2024',fc-7531],fc>=7531?'This definition shows no decline despite lower operating cash. Identify the offset before forecasting.':'The investment and sale assumptions no longer offset the operating decline.'];}],
5:['When do the options matter?','Cedar has 20 common shares, one zero-cost unit and two options at $14. Debt is 70. Quote values in USD millions except price.',
 [['Price per share ($)',24,8,40,.5],['Surplus cash',13,0,25.5,.5]],(p,c)=>{
 const options=Math.max(0,p-14)*2,eq=p*21+options;
 return [['Option payout',options],['All equity claims',eq],['Operating value',eq+70-c],p<=14?'The options have no intrinsic payout. Each extra dollar up to strike adds 21 to equity claims.':'Every additional dollar of price now adds 23 to total claims. The options participate above strike.'];}],
6:['Translate a peer multiple to a price','Use Cedar’s award terms and net debt of 57. Compare a different EBITDA normalization or peer set. Figures in USD millions except price.',
 [['EBITDA',75,50,95,1],['Operating multiple (×)',8,5,15,.5]],(e,x)=>{
 const ev=e*x;return [['Operating EV',ev],['Equity claims',ev-57],['Ordinary price ($)',offer(ev)],offer(ev)>14?'The options are in the money. Add the 28 of exercise value before dividing by 23.':'Below the strike use 21 participating shares and zero option payout.'];}],
7:['When does growth consume cash?','Keep 2027 after-tax operating profit at 45 and depreciation at 19. Vary investment in equipment and net working capital. USD millions.',
 [['Capital spending',26,10,55,1],['Increase in NWC',7,-10,30,1]],(cap,w)=>{
 const net=cap+w-19;return [['After-tax operating profit',45],['Net reinvestment',net],['Cash to all capital',45-net],net>45?'Reinvestment is greater than operating profit. Identify who funds the deficit.':'The cash model works only if the chosen investment can deliver the planned sales.'];}],
8:['Rebuild beta when leverage changes','Use 4% risk-free, 5% equity premium, 25% tax and an asset beta of 0.96. Hold the cost of debt fixed only for this illustration.',
 [['Debt weight (%)',25,0,60,1],['Borrowing cost (%)',8,3,15,.5]],(w,k)=>{
 const d=w/100,b=.96*(1+.75*d/(1-d)),e=.04+b*.05;
 return [['Equity beta',fmt(b)],['Cost of equity',pct(e)],['WACC',pct((1-d)*e+d*k/100*.75)],'Higher borrowing increases risk for equity holders. At high debt levels challenge both the borrowing rate and the assumption about debt beta.'];}],
9:['What supports the price?','Keep 2027–29 FCFF at 31, 36.5 and 47. Grow 2029 NOPAT of 54 to the first continuing year and fund that growth. USD millions.',
 [['WACC (%)',9,4,16,.25],['Growth (%)',3,0,8,.25],['New return (%)',12,5,22,.25]],(k,g,r)=>{
 if(k<=g) return 'The perpetuity requires WACC above growth. Lower growth or raise the required return.';
 if(r<g) return 'Growth requires more than all operating profit. Change the reinvestment assumptions for this mature-company model.';
 const w=k/100,first=54*(1+g/100)*(1-g/r),a=pv([31,36.5,47],w),b=first/(w-g/100)/(1+w)**3;
 return [['First continuing cash',first],['Present terminal value',b],['Enterprise value',a+b],['Terminal fraction',pct(b/(a+b))],(a+b>=581?'Above':'Below')+' the 581 market EV. Check the '+pct(g/r)+' reinvestment burden against the assumed return.'];}],
10:['Which bid is worth more?','The rival’s June 5 indication consisted of $85 cash and stock then worth about $115. Hold the share count fixed and ignore execution risk.',
 [['Change in bidder stock (%)',0,-20,20,.1]],x=>{
 const rival=85+115*(1+x/100);
 return [['Rival per share ($)',rival],['Microsoft cash ($)',196],['Rival less cash bid ($)',rival-196],rival>=196?'The rival has at least as much quoted value. Check approval risks and the time until payment.':'A decline in the stock component has erased the lead. A fixed cash offer avoids this price exposure.'];}],
11:['Can EPS rise while value falls?','Apply annual pretax savings in years 2–6, tax of 25%, integration cash of 6 after tax in year 1, a 4 fee and a 20 premium. USD millions except EPS.',
 [['Annual savings',8,0,20,.1]],s=>{
 const eps=(37.5+(17+s-6-7.04)*.75)/23,net=.75*s*pv([0,1,1,1,1,1],.1)-6/1.1-4-20;
 return [['Year 2 EPS ($)',fmt(eps)],['EPS change',pct(eps/1.875-1)],['Net value to buyer',net],eps>=1.875&&net<0?'This is the disagreement. Year 2 earnings cover the larger share count, yet the savings fall short of paying for the deal.':net>=0?'Both tests clear under these assumptions. Check whether the savings can arrive on time.':'Neither threshold is met. Hold the price constant and test the savings required.'];}],
12:['How much does exit pricing matter?','Keep opening sponsor equity of 180, year-three closing debt of 171.02888 and cash of 10. Use one investment and one distribution. USD millions.',
 [['Exit EBITDA',60,35,80,1],['Exit multiple (×)',8,4,11,.25]],(e,x)=>{
 const dist=Math.max(0,e*x+10-171.02888),moic=dist/180;
 return [['Sponsor proceeds',dist],['Money multiple',mult(moic)],['Annualized return',pct(Math.cbrt(moic)-1)],dist===0?'Debt consumes all sale proceeds. The displayed annual loss is a total-loss convention. Rebuild the creditor waterfall.':moic>=1.25**3?'The 25% annual target is covered. Check how much depends on a richer multiple.':'This misses the 25% target. Which operating change could justify the required exit price?'];}],
13:['Reprice the euro notes','Apply the same change in required yield to both PepsiCo maturities at settlement. Assume annual cash flows and no early call. Prices per €100.',
 [['Yield shock (bp)',0,-200,300,5]],x=>{
 const a=par(3,3.75,.03767+x/1e4),b=par(9,4.25,.04274+x/1e4);
 return [['2029 price',fmt(a)],['2035 price',fmt(b)],['Coupon change (€m)',0],'The investor’s price moves as yields change. The issuer still owes €40 million of annual coupons while both bonds are outstanding.'];}],
14:['Shift the offering mix','Ten million shares sell at $20 with a 5% fee and 3 of fixed issuer costs. The company wants 90. Dollar amounts in millions.',
 [['New shares (millions)',4,0,10,.1]],x=>{
 const cash=19*x-3;return [['Issuer net cash',cash],['Selling holders net',19*(10-x)],['Outstanding shares (m)',40+x],cash>=90?'The issuer clears its cash objective. Who bears the dilution?':'The issuer is short by '+fmt(90-cash)+'. A secondary block can be large while the issuer raises little.'];}],
15:['What can the board distribute?','Cash above minimum is 55. The upgrade consumes 40. Protect a cushion after the delayed receipts. USD millions.',
 [['Collection delay',8,0,20,1],['Extra cushion',0,0,8,1]],(delay,pad)=>{
 const available=55-40-delay-pad;
 return [['Before dividend and cushion',15-delay],['Maximum dividend',Math.max(0,available)],['Additional funding needed',Math.max(0,-available)],available<0?'Even a zero dividend leaves a financing need.':'The ceiling leaves exactly the requested cushion. What could make you recommend less?'];}],
16:['Does asset repricing cover deposits?','Hold earning assets of 1,000 and paid deposits of 800 fixed. Apply a 100 bp market rise to a fraction of assets. The starting margin is 3.60%.',
 [['Assets repricing (%)',40,0,100,1],['Deposit beta (%)',75,0,100,1]],(a,d)=>{
 const change=.1*a-.08*d;
 return [['Interest income change',.1*a],['Interest expense change',.08*d],['New margin',pct((36+change)/1000)],'The margin changes by '+fmt(change*10)+' basis points on the earning-asset base, before changes in deposit mix.'];}],
17:['Which claim loses the next dollar?','Deduct 8 in costs. The first 75 goes to senior debt. The next 50 is split in proportion to unsecured claims of 30 and 20. USD millions.',
 [['Gross sale price',118,40,170,1]],x=>{
 const senior=Math.min(75,x-8),pool=Math.max(0,Math.min(50,x-83));
 return [['Senior paid',senior],['Unsecured A',pool*.6],['Unsecured B',pool*.4],['Common residual',Math.max(0,x-133)],x<=83?'Common and unsecured holders receive nothing.':x<=133?'The unsecured class is receiving the marginal dollar up to full repayment.':'Creditors are covered. Additional value reaches the common owners.'];}],
18:['Size the operating loan','Annual cash available is 12.5, 15 and 17.5. Fully amortize in three years using service at the coverage limit. USD millions.',
 [['Minimum DSCR (×)',1.25,1,2,.05],['Loan rate (%)',8,0,16,.5]],(x,k)=>{
 const loan=pv([12.5/x,15/x,17.5/x],k/100);
 return [['First payment',12.5/x],['Opening capacity',loan],['First principal',12.5/x-loan*k/100],loan>=30.24?'The scheduled debt can refinance 30.24 of construction borrowing before fees.':'The construction balance of 30.24 exceeds modeled takeout capacity. Identify another source.'];}],
19:['What must new sales contribute?','Opening ARR is 150. Hold the closing target at 210. A new logo is worth an assumed 30 ÷ 35 in annual recurring revenue. USD millions.',
 [['Net dollar retention (%)',105,70,150,1]],x=>{
 const kept=1.5*x,gap=Math.max(0,210-kept);
 return [['Existing group ARR',kept],['New ARR needed',gap],['New customers needed',String(Math.ceil(gap*35/30-1e-10))],'The customer count assumes identical customer sizes. Rebuild it with sales capacity and contract dates.'];}],
20:['When does cash tax reverse?','The machine costs 100 and book depreciation is 20. Spread remaining tax basis over years 2–5. Annual pre-depreciation profit is 100. USD millions.',
 [['First tax deduction',60,20,100,1],['Tax rate (%)',25,0,45,1]],(d,k)=>{
 const t=k/100;
 return [['Year 1 current tax',(100-d)*t],['Closing year 1 DTL',(d-20)*t],['Year 2 current tax',(100-(100-d)/4)*t],['Five-year tax',400*t],'Accelerating deductions shifts the payments. Lifetime tax stays the same at a fixed tax rate with full utilization.'];}]
};
const [title,context,params,calc]=labs[Number(node.dataset.lab)];
node.innerHTML='<div class="cap">Change an assumption</div><h2></h2><p></p><div class="controls"></div><div aria-live="polite" aria-atomic="true" class="numbers"></div><button type="button" class="reset">Reset example</button>';
node.querySelector('h2').textContent=title;
node.querySelector('p').textContent=context;
const controls=node.querySelector('.controls'),out=node.querySelector('.numbers');
const inputs=params.map(([title,initial,min,max,step],i)=>{
 const wrap=document.createElement('div'),id='input'+i;
 wrap.innerHTML='<label for="'+id+'"></label><input id="'+id+'" type="number"><input type="range">';
 const [number,bar]=wrap.querySelectorAll('input');
 wrap.querySelector('label').textContent=title;
 for(const el of [number,bar])Object.assign(el,{min,max,step,value:initial});
 bar.setAttribute('aria-label',title+' slider');
 bar.addEventListener('input',()=>{number.value=bar.value;update()});
 number.addEventListener('input',()=>{if(number.value!=='')bar.value=number.value;update()});
 controls.append(wrap);
 return [number,bar];
});
function update(){
 for(const [n] of inputs){
  if(n.value===''||!n.validity.valid){
   out.textContent='Enter '+n.min+' to '+n.max+' in steps of '+n.step+'.';return;
  }
 }
 const result=calc(...inputs.map(([n])=>Number(n.value)));
 out.replaceChildren();
 if(typeof result==='string'){out.textContent=result;return}
 const note=result.pop(),dl=document.createElement('dl');
 for(const [name,val] of result){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=name;dd.textContent=typeof val==='number'?fmt(val):val;dl.append(dt,dd);
 }
 const p=document.createElement('p');p.textContent=note;
 out.append(dl,p);
}
node.querySelector('button').addEventListener('click',()=>{inputs.forEach((pair,i)=>pair.forEach(x=>x.value=params[i][1]));update()});
update();node.hidden=false;
const link=document.querySelector('a[href="#change"]');if(link)link.hidden=false;
})();
