(() => {
 const form=document.getElementById('find'),q=document.getElementById('q');
 const area=document.querySelector('.hits'),status=document.getElementById('result-count');
 const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'");
 const corpus=(window.bookRows||[]).map(([parent,title,body,href,type])=>({
  parent,title,body,href,type,head:normalize(title),source:normalize(parent),
  text:normalize([parent,title,body].join(' '))
 }));
 const aliases={ev:'enterprise value',fcff:'free cash flow to the firm',ppa:'purchase price allocation',
  ma:'mergers and acquisitions',merger:'acquisition',ipo:'initial public offering',irr:'internal rate of return',
  wacc:'cost of capital',dilution:'diluted',nwc:'working capital',dcf:'discounted cash flow',lbo:'buyout'};
 function show(){
  const query=normalize(q.value.trim());
  area.replaceChildren();
  if(!query){status.textContent='';return}
  const words=query.split(/\s+/);
  const results=[];
  for(const item of corpus){
   const full=words.every(w=>item.text.includes(w));
   if(!full&&!(aliases[query]&&item.text.includes(aliases[query])))continue;
   const score=Number(full)*10+Number(item.head.includes(query))*20+Number(item.source.startsWith(query+' /'))*40+
     Number(item.text.includes(query))*4+Number(item.type==='lesson')+Number(item.source.includes(query))*3;
   results.push({score,item});
  }
  status.textContent=results.length?results.length+(results.length===1?' match':' matches'):'No matches. Try a shorter term or a source ID.';
  const fragment=document.createDocumentFragment();
  for(const {item} of results.sort((a,b)=>b.score-a.score)){
   const row=document.createElement('a'),desc=document.createElement('p'),title=document.createElement('h2'),cat=document.createElement('span');
   row.href=item.href;cat.textContent=item.parent;cat.className='small';title.textContent=item.title;
   const s=normalize(item.body);
   let hit=s.indexOf(query);if(hit<0)hit=s.indexOf(words[0]);
   let start=Math.max(0,hit-60);
   if(start)start=Math.max(0,item.body.lastIndexOf(' ',start)+1);
   const excerpt=item.body.slice(start,start+230).trim();
   desc.textContent=(start?'…':'')+excerpt+(item.body.length>start+230?'…':'');
   row.append(cat,title,desc);fragment.append(row);
  }
  area.append(fragment);
 }
 q.addEventListener('input',show);
 form.addEventListener('submit',evt=>{evt.preventDefault();location.hash=encodeURIComponent(q.value.trim());show()});
 for(const button of document.querySelectorAll('.suggestions button'))button.addEventListener('click',()=>{
  q.value=button.textContent;q.focus();show();
 });
 function hash(){
  try{q.value=decodeURIComponent(location.hash.slice(1))}catch{q.value=''}
  show();
 }
 window.addEventListener('hashchange',hash);
 if(location.hash)hash();else show();
})();
