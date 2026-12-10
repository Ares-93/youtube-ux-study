const app = document.querySelector('#app');
const find = 'Find a podcast about better sleep that is longer than 20 minutes. Open the episode you would choose.';
const tests = {
  baseline:['Original podcast task',find,'home'],
  mixed:['Mixed search results',find,'home'],
  shortcut:['Visible duration shortcut',find,'home'],
  navigation:['First click on Home','You want to browse podcast shows without searching for a title. Where would you tap first?','home'],
  duration:['Choosing by duration','You have 35 minutes. Open a full episode about sleep that lasts between 20 and 35 minutes.','list'],
  reset:['Changing your mind','You just looked for long episodes. Now find a sleep tip under one minute and open it.','list']
};
const items = {
  science:['The science of better sleep','48:32','The Sleep Edit'],
  routine:['Building a better bedtime routine','32:18','Everyday Health'],
  short:['One sleep habit','0:42','Shorts'],
  quick:['Why we wake up','8:10','Sleep Journal']
};
const task = new URLSearchParams(location.search).get('task');
const preview = new URLSearchParams(location.search).has('preview');
const key = 'youtube-ux-pending-'+task+(preview?'-preview':'');
let record, screen, start, longOnly, previous;
const textButton = (label,action,cls='') => {const b=document.createElement('button'); b.textContent=label;b.className=cls;b.onclick=action;return b};
function stage(name, number){
 app.className=name;
 const progress=document.querySelector('#progress');
 progress.hidden=!number;
 if(number){progress.textContent=['','Welcome','Prototype task','Ease rating','Feedback','Finished'][number]+' · '+number+' of 5';progress.style.setProperty('--progress',number*20+'%')}
}
function intro(){
 if(!Object.hasOwn(tests,task)){
   stage('library',0);
   app.innerHTML='<h1>Study tasks</h1><p>Choose a task to begin.</p><div class="grid"></div>';
   for(const [id,[label]] of Object.entries(tests)){
     const a=document.createElement('a');a.className='tile';a.href='?task='+id+(preview?'&preview':'');a.textContent=label;app.lastChild.append(a);
   }
   return;
 }
 stage('panel',1);
 app.innerHTML='<h1>Welcome to the study</h1><p>Try one task in a YouTube prototype, then tell us how it felt.</p><p class="muted">We’ll save your taps, time, ease rating and optional comment. You can stop the task at any point. Your screen and microphone stay off.</p>';
 app.append(textButton('Continue',brief,'primary'));
}
function brief(){
 stage('panel',2);app.innerHTML='<h1>Your task</h1><p></p>';
 app.querySelector('p').textContent=tests[task][1];app.append(textButton('Start task',begin,'primary'));
}
function begin(){
 record={version:'1.0',id:crypto.randomUUID(),task,taps:0,misses:0,usedFilter:false,path:[],selected:''};
 start=performance.now();longOnly=task==='reset';previous='results';show(tests[task][2]);
}
function log(action){if(record.path.length<220)record.path.push((elapsed()).toFixed(1)+'s '+screen+' / '+action)}
function elapsed(){return (performance.now()-start)/1000}
function finish(ok){record.outcome=ok?'completed':'gave-up';record.seconds=Number(elapsed().toFixed(1));feedback()}
function selectItem(id){
 record.selected=id;
 const ok= task==='duration'?id==='routine':task==='reset'?id==='short':['science','routine'].includes(id);
 if(ok && ['science','routine'].includes(id)){show(id);return}
 if(ok){finish(true);return} previous=screen;show('other');
}
function show(next){
 stage('prototype',2);
 screen=next;app.innerHTML='<div class="layout"><aside><h1></h1><p class="muted">Use the prototype as you normally would.</p></aside><section class="phone" aria-label="YouTube prototype"></section></div>';
 app.querySelector('h1').textContent=tests[task][1];app.querySelector('aside').append(textButton('I can’t finish this task',()=>{log('gave up');finish(false)},'skip'));
 const phone=app.querySelector('.phone');
 phone.onclick=e=>{if(!e.target.closest('button')){record.taps++;record.misses++;log('miss');if(task==='navigation')finish(false)}};
 function action(label,fn){record.taps++;log(label);fn()}
 function target(name,x,y,w,h,fn){const b=textButton('',()=>action(name,fn),'hot');b.setAttribute('aria-label',name);Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});phone.append(b)}
 function btn(label,fn,parent=phone){parent.append(textButton(label,()=>action(label,fn)))}
 function filter(){record.usedFilter=true;longOnly=true;show(task==='baseline'?'filtered':'list')}
 if(['list','menu','duration-menu','other'].includes(next)){
   phone.classList.add('native');phone.innerHTML='<div class="toolbar"></div>';const bar=phone.firstChild;
   btn('‹ Back',()=>show(next==='other'?previous:next==='duration-menu'?'menu':next==='menu'?'list':'search'),bar);
   if(next==='other'){const p=document.createElement('p');p.textContent=items[record.selected][0]+' · '+items[record.selected][1];phone.append(p);return}
   if(next==='menu'){btn('Search filters',()=>show('duration-menu'));return}
   if(next==='duration-menu'){btn('Over 20 minutes',filter);btn('Any duration',()=>{longOnly=false;show('list')});return}
   const label=document.createElement('span');label.textContent='better sleep podcast';bar.append(label);btn('⋮',()=>show('menu'),bar);bar.lastChild.setAttribute('aria-label','More search options');
   const chips=document.createElement('div');chips.className='chips';phone.append(chips);
   btn('All',()=>{longOnly=false;show('list')},chips);
   if(longOnly)btn('Over 20 minutes ×',()=>{longOnly=false;show('list')},chips);
   else if(task==='shortcut')btn('Long Videos / Podcasts',filter,chips);
   const order=longOnly?['science','routine']:task==='duration'?['science','quick','routine','short']:['short','quick','science','routine'];
   for(const id of order){const [title,time,channel]=items[id];const card=textButton('',()=>action('Open '+id,()=>selectItem(id)),'card');card.innerHTML='<span class="art"><strong></strong><small></small></span><span class="meta"></span>';card.querySelector('strong').textContent=title;card.querySelector('small').textContent=time;card.querySelector('.meta').textContent=channel;phone.append(card)}return
 }
 const img=document.createElement('img');img.src='assets/'+next+'.png';img.alt={home:'YouTube Home',search:'Search suggestions',results:'Mixed search results',filtered:'Long episodes',filters:'Duration filter options',options:'Search options',science:'The science of better sleep',routine:'Building a better bedtime routine'}[next];phone.append(img);
 if(next==='home'){
   target('Search',87,5,13,6,()=>task==='navigation'?finish(false):show('search'));
   if(task==='navigation')target('Podcasts',62,10,21,5.5,()=>finish(true));
 }else if(next==='search'){
   const search=()=>show(task==='baseline'?'results':'list');target('Search better sleep podcast',0,9,100,11,search);target('Search keyboard submit',84,85,16,8,search);target('Back',0,5,10,5,()=>show('home'));
 }else if(next==='results'||next==='filtered'||next==='options'){
   if(next==='options'){target('Search filters',47,6,52,11,()=>show('filters'));target('Dismiss menu',0,19,100,81,()=>show(previous));return}
   target('More search options',88,4,12,8,()=>{previous=next;show('options')});target('Open first episode',0,17,98,37,()=>selectItem('science'));
   target('Open second result',0,54,98,36,()=>selectItem(next==='filtered'?'routine':'short'));target('Back',0,4,12,8,()=>show('search'));
 }else if(next==='filters'){
   target('Over 20 minutes',0,62,100,8,filter);target('Back',0,4,16,9,()=>show(previous));
 }else {finishAfterPaint()}
 function finishAfterPaint(){record.seconds=Number(elapsed().toFixed(1));record.outcome='completed';app.querySelector('.skip').remove();app.querySelector('aside').append(textButton('Continue to rating',feedback,'primary'))}
}
function feedback(){
 stage('panel',3);
 app.innerHTML='<h1>How easy or difficult was the task?</h1><form><fieldset aria-label="Ease rating"><div class="scale"></div><div class="ends"><span>Very difficult</span><span>Very easy</span></div></fieldset><button class="primary">Continue</button></form>';
 const form=app.querySelector('form');
 for(let i=1;i<=5;i++){const l=document.createElement('label');l.className='choice';l.innerHTML='<input required type="radio" name="ease" value="'+i+'"><span>'+i+'</span>';form.querySelector('.scale').append(l)}
 form.onsubmit=e=>{e.preventDefault();record.ease=Number(form.elements.ease.value);comment()};
}
function comment(){
 stage('panel',4);
 app.innerHTML='<form><h1><label for="note">What, if anything, slowed you down?</label></h1><p class="muted">Optional</p><textarea id="note" maxlength="500"></textarea><button class="primary">Finish study</button></form>';
 app.querySelector('form').onsubmit=e=>{e.preventDefault();record.note=app.querySelector('textarea').value.trim();sessionStorage.setItem(key,JSON.stringify(record));send()};
}
async function send(){
 app.innerHTML='<h1>Saving your response…</h1>';
 try{
   if(!preview){if(!window.COLLECTOR)throw Error('offline');const response=await fetch(window.COLLECTOR,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(record),signal:AbortSignal.timeout(35000)});const receipt=await response.json();if(!receipt.ok||receipt.id!==record.id)throw Error('unconfirmed')}
   stage('panel',5);sessionStorage.removeItem(key);app.innerHTML='<h1>Thanks for testing.</h1><p></p>';app.querySelector('p').textContent=preview?'Preview finished. No response was sent.':'Your response was saved. You can close this page.';
 }catch{app.innerHTML='<h1>Save could not be confirmed.</h1><p>Your response is kept in this tab. Retry to confirm it.</p>';app.append(textButton('Retry saving',send,'primary'))}
}
const pending=sessionStorage.getItem(key);if(pending&&Object.hasOwn(tests,task)){record=JSON.parse(pending);send()}else intro();
