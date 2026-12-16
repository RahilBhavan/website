(() => {
 const text=document.getElementById('needle'),topic=document.getElementById('topic'),type=document.getElementById('type');
 const fold=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
 const rows=window.archiveRows.map(([code,author,chapters,passage,search])=>{
  const li=document.getElementById(code);
  const info=document.createElement('span'),open=document.createElement('a');
  info.textContent=author;info.className='small';li.firstElementChild.append(info);
  open.href=passage;open.target='_blank';open.rel='noopener noreferrer';open.textContent='Open ↗';open.setAttribute('aria-label','Open original source in a new tab, '+code);open.className='jump';
  li.append(open);
  return {li,code,chapters:chapters.split(' '),index:fold(li.textContent+' '+search+' '+author)};
 });
 const collections=document.querySelectorAll('.collection');
 function filter(){
  let n=0;
  const words=fold(text.value.trim()).split(/\s+/);
  for(const row of rows){
   row.li.hidden=!(row.code.startsWith(type.value)&&(!topic.value||row.chapters.includes(topic.value))&&words.every(w=>row.index.includes(w)));
   if(!row.li.hidden)n++;
  }
  for(const section of collections){
   const count=section.querySelectorAll('li:not([hidden])').length;
   section.hidden=count===0;section.querySelector('h2 span').textContent=count;
  }
  document.getElementById('matches').textContent=n?n+' of '+rows.length+' readings':'No readings match. Clear a filter or try another term.';
 }
 for(const control of [text,type,topic])control.addEventListener('input',filter);
 function clear(){text.value='';topic.value='';type.value='';filter()}
 document.getElementById('clear').addEventListener('click',()=>{clear();text.focus()});
 document.querySelector('.filter').hidden=false;
 function focusRow(){
  const target=document.getElementById(location.hash.slice(1));
  if(target&&target.tagName==='LI'){
   if(target.hidden)clear();
   target.scrollIntoView({block:'start'});
  }
 }
 const chapter=new URLSearchParams(location.search).get('chapter');
 if(chapter&&Array.from(topic.options).some(opt=>opt.value===chapter))topic.value=chapter;
 filter();
 window.addEventListener('hashchange',focusRow);
 if(location.hash)requestAnimationFrame(focusRow);
})();
