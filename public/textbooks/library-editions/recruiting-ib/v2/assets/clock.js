(() => {
 const task=document.querySelector('.attempt');
 if(!task)return;
 const watch=document.querySelector('.watch'),summary=task.querySelector('summary');
 const dock=watch.parentElement;
 const mobile=matchMedia('(max-width:840px)');
 let start,interval,printing=false,before=[];
 function place(){
  if(start===undefined)return;
  document.body.classList.toggle('floating',mobile.matches);
  if(mobile.matches)document.body.append(watch);
  else {dock.insertBefore(watch,dock.querySelector('.small'));dock.closest('details').open=true}
 }
 mobile.addEventListener('change',place);
 window.addEventListener('beforeprint',()=>{
  if(printing)return;
  printing=true;
  before=[task,...task.querySelectorAll('.oral')].filter(x=>!x.open);
  for(const x of before)x.open=true;
 });
 window.addEventListener('afterprint',()=>{
  for(const x of before)x.open=false;
  before=[];printing=false;
 });
 const total=Number(task.dataset.minutes)*60;
 const pad=n=>String(n).padStart(2,'0');
 const finish=document.createElement('button');
 const value=document.createElement('span');
 const toggle=document.createElement('button');
 watch.append(value,finish,toggle);
 finish.textContent='Finish';
 toggle.textContent='Hide timer';
 toggle.addEventListener('click',()=>{
  value.hidden=!value.hidden;
  toggle.textContent=value.hidden?'Show timer':'Hide timer';
 });
 function seconds(){return Math.max(0,Math.floor((Date.now()-start)/1000))}
 function clock(s){return pad(Math.floor(s/60))+':'+pad(s%60)}
 function tick(){
  const left=total-seconds();
  value.textContent=left>0?clock(left)+' left':'Time up  +'+clock(-left);
  value.classList.toggle('expired',left<=0);
 }
 finish.addEventListener('click',()=>{
  clearInterval(interval);
  value.hidden=false;
  value.textContent=clock(seconds())+' elapsed';
  finish.hidden=toggle.hidden=true;
  value.tabIndex=-1;value.focus({preventScroll:true});
  summary.textContent='Review your questions';
 });
 task.addEventListener('toggle',()=>{
  if(printing||!task.open||start!==undefined)return;
  start=Date.now();
  summary.textContent='Questions open · hiding them keeps time running';
  watch.hidden=false;
  document.body.classList.add('running');
  place();
  tick();interval=setInterval(tick,1000);
 });
})();
