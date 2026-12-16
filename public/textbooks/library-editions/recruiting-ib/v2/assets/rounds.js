(() => {
 const article=document.querySelector('article');
 const prompts=Array.from(article.querySelectorAll('p')).filter(p=>/^R\d\d\b/.test(p.textContent));
 const controls=document.createElement('section');
 controls.className='practice-pick';
 controls.innerHTML='<h2>Pick a question</h2><label for="round">Choose a round</label><div class="query"><select id="round"><option value="all">All six rounds</option></select><button type="button">Draw one</button></div><p aria-live="polite">Try to answer in one minute.</p>';
 const menu=controls.querySelector('select'),button=controls.querySelector('button'),picked=controls.querySelector('p');
 article.querySelectorAll('h2').forEach((h,i)=>{
  if(i>=6)return;
  const opt=document.createElement('option');opt.value=i;opt.textContent=h.textContent;menu.append(opt);
 });
 let bag=[];
 function reset(){bag=[];button.textContent='Draw one';picked.textContent='Try to answer in one minute.'}
 menu.addEventListener('change',reset);
 button.addEventListener('click',()=>{
  if(!bag.length)bag=prompts.filter((_,i)=>menu.value==='all'||Math.floor(i/5)===Number(menu.value));
  const index=Math.floor(Math.random()*bag.length);
  picked.textContent=bag.splice(index,1)[0].textContent;
  button.textContent=bag.length?'Next question':'New set';
 });
 article.querySelector('h2').before(controls);
})();
