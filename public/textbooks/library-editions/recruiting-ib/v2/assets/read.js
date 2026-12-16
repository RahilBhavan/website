(() => {
 const menu=document.querySelector('aside details');
 if(menu&&matchMedia('(max-width:840px)').matches&&!document.querySelector('.attempt'))menu.open=false;
 for(const table of document.querySelectorAll('article table')){
  const head=table.querySelectorAll('th');
  Array.from(table.querySelectorAll('tbody tr:first-child > td')).forEach((cell,i)=>{
   if(cell.classList.contains('align-right'))head[i].style.textAlign='right';
  });
  const wrap=table.parentElement;
  const title=Array.from(document.querySelectorAll('article h2')).filter(h=>h.compareDocumentPosition(table)&Node.DOCUMENT_POSITION_FOLLOWING).pop();
  if(title)wrap.setAttribute('aria-label',title.textContent+'. Scroll horizontally if needed.');
 }
 for(const a of document.querySelectorAll('article a[href$=".xlsx"]'))a.setAttribute('download','');
})();
