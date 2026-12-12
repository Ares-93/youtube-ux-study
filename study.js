const app = document.querySelector('#app');
const find = 'Find a podcast about better sleep that is longer than 20 minutes. Open the episode you would choose.';
const tests = {
  shortcut:['Find a longer sleep podcast',find,'home'],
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
const retiredTask = task === 'baseline' || task === 'mixed';
const key = 'youtube-ux-pending-'+task+(preview?'-preview':'');
let record, screen, start, longOnly, previous, listFrom, searchFrom, query;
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
   if(retiredTask)app.querySelector('p').textContent='This podcast task was retired. Choose Find a longer sleep podcast to open the current version.';
   for(const [id,[label]] of Object.entries(tests)){
     const a=document.createElement('a');a.className='tile';a.href='?task='+id+(preview?'&preview':'');a.textContent=label;app.lastChild.append(a);
   }
   return;
 }
 stage('panel',1);
 app.innerHTML='<h1>Welcome to the study</h1><p>Try one task in a YouTube prototype, then tell us how it felt.</p><p class="muted">We’ll save your taps, time, ease rating and optional comment. You can also choose to record the study tab.</p>';
 app.append(textButton('Continue',brief,'primary'));
}
function brief(){
 stage('panel',2);app.innerHTML='<h1>Your task</h1><p></p>';
 app.querySelector('p').textContent=tests[task][1];
 const info=document.createElement('p');info.className='muted';info.setAttribute('role','status');
 const available=prepareCapture();
 info.textContent=available?'Optional: record only this study tab, without audio, for up to two minutes. Recording stops before feedback. '+(preview?'This preview never uploads the clip.':'If you submit the clip, the researcher can view it in their private Google Drive.'):'Tab recording is unavailable in this browser. Continue here or open the study in desktop Chrome.';
 app.append(info);
 const skip=textButton('Start without recording',begin);
 if(available){
   const opt=textButton('Choose study tab and start',async()=>{
     skip.disabled=opt.disabled=true;
     try{await startCapture();begin()}catch(e){
       info.textContent=e.name==='NotAllowedError'?'Sharing was canceled. Choose the study tab again or start without recording.':e.message;
       skip.disabled=opt.disabled=false;
     }
   },'primary');app.append(opt,document.createTextNode(' '));
 }
 app.append(skip);
}
function begin(){
 record={version:'1.1',id:crypto.randomUUID(),task,taps:0,misses:0,usedFilter:false,path:[],selected:'',prototypeBlocked:false};
 start=performance.now();longOnly=task==='reset';previous='list';listFrom='home';searchFrom='home';query='better sleep podcast';show(tests[task][2]);
}
function log(action){if(record.path.length<220)record.path.push((elapsed()).toFixed(1)+'s '+screen+' / '+action)}
function elapsed(){return (performance.now()-start)/1000}
function finish(ok){stopCapture();record.outcome=ok?'completed':'gave-up';record.seconds=Number(elapsed().toFixed(1));feedback()}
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
 if(recorder?.state==='recording'){
   const stop=textButton('Stop tab recording',stopCapture);
   app.querySelector('aside').append(stop);
   captureDone.then(()=>stop.remove());
 }
 const phone=app.querySelector('.phone');
 phone.onclick=e=>{if(!e.target.closest('button,input,label,a,form')){record.taps++;record.misses++;log('unwired tap')}};
 function action(label,fn){record.taps++;if(!record.firstAction)record.firstAction=label;log(label);fn()}
 function target(name,x,y,w,h,fn,parent=phone){const b=textButton('',()=>action(name,fn),'hot');b.setAttribute('aria-label',name);Object.assign(b.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});parent.append(b)}
 function btn(label,fn,parent=phone){parent.append(textButton(label,()=>action(label,fn)))}
 function filter(){record.usedFilter=true;longOnly=true;show('list')}
 if(['list','menu','duration-menu','other'].includes(next)){
   phone.classList.add('native');phone.innerHTML='<div class="toolbar"></div>';const bar=phone.firstChild;
   btn('‹ Back',()=>show(next==='other'?previous:next==='duration-menu'?'menu':next==='menu'?'list':listFrom),bar);
   if(next==='other'){const p=document.createElement('p');p.textContent=items[record.selected][0]+' · '+items[record.selected][1];phone.append(p);return}
   if(next==='menu'){btn('Search filters',()=>show('duration-menu'));return}
   if(next==='duration-menu'){btn('Over 20 minutes',filter);btn('Any duration',()=>{longOnly=false;show('list')});return}
   const label=document.createElement('span');label.textContent=query;bar.append(label);btn('⋮',()=>show('menu'),bar);bar.lastChild.setAttribute('aria-label','More search options');
   const chips=document.createElement('div');chips.className='chips';phone.append(chips);
   btn('All',()=>{longOnly=false;show('list')},chips);
   if(longOnly)btn('Over 20 minutes ×',()=>{longOnly=false;show('list')},chips);
   else if(task==='shortcut')btn('Over 20 minutes',filter,chips);
   const order=longOnly?['science','routine']:task==='duration'?['science','quick','routine','short']:['short','quick','science','routine'];
   for(const id of order){const [title,time,channel]=items[id];const card=textButton('',()=>action('Open '+id,()=>selectItem(id)),'card');card.innerHTML='<span class="art"><strong></strong><small></small></span><span class="meta"></span>';card.querySelector('strong').textContent=title;card.querySelector('small').textContent=time;card.querySelector('.meta').textContent=channel;phone.append(card)}return
 }
 const openPodcasts=()=>task==='navigation'?finish(record.firstAction==='Podcasts'):show('podcasts');
 function openSearch(origin){if(task==='navigation'){finish(false);return}searchFrom=origin;show('search')}
 function openResults(origin,nextQuery='better sleep podcast'){listFrom=origin;longOnly=false;query=nextQuery;show('list')}
 if(next==='home'){
   phone.classList.add('scroll-phone');
   const hero=document.createElement('div');hero.className='home-art';phone.append(hero);
   const img=document.createElement('img');img.src='assets/home.png';img.alt='YouTube Home feed';hero.append(img);
   target('Search',87,5,13,6,()=>openSearch('home'),hero);
   target('Podcasts',62,10,21,5.5,openPodcasts,hero);
   const feed=document.createElement('section');feed.className='native home-feed';feed.innerHTML='<h2>Podcasts</h2><p>Browse shows and episodes.</p>';phone.append(feed);
   btn('Podcasts',openPodcasts,feed);
 }else if(next==='podcasts'||next==='search'){
   phone.classList.add('native','scroll-phone');
   const bar=document.createElement('div');bar.className='toolbar';
   phone.append(bar);btn('‹ Back',()=>show(next==='podcasts'?'home':searchFrom),bar);
   const h=document.createElement('h2');h.className='route-title';h.textContent=next==='podcasts'?'Podcasts':'Search YouTube';bar.append(h);
   if(next==='podcasts')btn('Search',()=>openSearch('podcasts'),bar);
   else {
     const form=document.createElement('form');form.className='yt-search-form';
     const field=document.createElement('input');field.type='search';field.name='q';field.required=true;field.placeholder='Search videos and podcasts';field.setAttribute('aria-label','Search videos and podcasts');
     const go=textButton('Search',null);go.type='submit';form.append(field,go);phone.append(form);
     form.onsubmit=e=>{e.preventDefault();const q=field.value.trim();if(!q)return;action('Submit search',()=>openResults('search',q));};
   }
   const choices=document.createElement('div');choices.className='topic-results';phone.append(choices);
   const caption=document.createElement('p');caption.textContent=next==='podcasts'?'Browse by topic':'Suggested search';choices.append(caption);
   btn('Better sleep podcasts',()=>openResults(next),choices);
 }else{
   const img=document.createElement('img');img.src='assets/'+next+'.png';img.alt=items[next][0];phone.append(img);finishAfterPaint();
 }
 function finishAfterPaint(){stopCapture();record.seconds=Number(elapsed().toFixed(1));record.outcome='completed';app.querySelector('.skip').remove();app.querySelector('aside').append(textButton('Continue to rating',feedback,'primary'))}
}
function feedback(){
 stage('panel',3);
 app.innerHTML='<h1>How easy or difficult was the task?</h1><form><fieldset aria-label="Ease rating"><div class="scale"></div><div class="ends"><span>Very difficult</span><span>Very easy</span></div></fieldset><button class="primary">Continue</button></form>';
 const form=app.querySelector('form');
 for(let i=1;i<=5;i++){const l=document.createElement('label');l.className='choice';l.innerHTML='<input required type="radio" name="ease" value="'+i+'"><span>'+i+'</span>';form.querySelector('.scale').append(l)}
 form.onsubmit=e=>{e.preventDefault();record.ease=Number(form.elements.ease.value);comment()};
}
async function comment(){
 await captureDone;
 stage('panel',4);
 app.innerHTML='<form><h1><label for="note">What, if anything, slowed you down?</label></h1><p class="muted">Optional</p><textarea id="note" maxlength="500"></textarea><button class="primary">Finish study</button></form>';
 const form=app.querySelector('form');
 const blocked=document.createElement('label');blocked.className='block-check';blocked.innerHTML='<input type="checkbox" id="prototypeBlocked"> A control I expected to use didn’t work.';
 form.insertBefore(blocked,form.querySelector('button'));
 if(clip){
   const label=document.createElement('label');label.style.display='block';label.innerHTML='<input type="checkbox" id="includeClip"> '+(preview?'Include tab recording in this preview (no upload)':'Include my tab recording and save it to the researcher’s private Google Drive.');
   form.insertBefore(label,form.querySelector('button'));
 }else if(captureMessage){const msg=document.createElement('p');msg.textContent=captureMessage;form.prepend(msg)}
 form.onsubmit=e=>{e.preventDefault();record.prototypeBlocked=!!form.querySelector('#prototypeBlocked:checked');const note=app.querySelector('textarea').value.trim();record.note=record.prototypeBlocked?('[Prototype blocked] '+note).slice(0,500):note;record.clipConsent=!!form.querySelector('#includeClip:checked');if(!record.clipConsent)clip=null;if(!record.clipConsent)sessionStorage.setItem(key,JSON.stringify(record));send()};
}
async function send(){
 app.innerHTML='<h1>Saving your response…</h1>';
 try{
   if(!preview){if(!window.COLLECTOR)throw Error('offline');const payload={...record};if(record.clipConsent&&clip)payload.clip=await encodeClip(clip);const response=await fetch(window.COLLECTOR,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),signal:AbortSignal.timeout(100000)});const receipt=await response.json();if(!receipt.ok||receipt.id!==record.id||(payload.clip&&!receipt.clipSaved))throw Error('unconfirmed')}
   clip=null;
   stage('panel',5);sessionStorage.removeItem(key);app.innerHTML='<h1>Thanks for testing.</h1><p></p>';app.querySelector('p').textContent=preview?'Preview finished. No response was sent.':'Your response was saved. You can close this page.';
 }catch{app.innerHTML='<h1>Save could not be confirmed.</h1><p>Your response is kept in this tab. Retry to confirm it.</p>';app.append(textButton('Retry saving',send,'primary'))}
}
const pending=sessionStorage.getItem(key);if(pending&&Object.hasOwn(tests,task)){record=JSON.parse(pending);send()}else intro();
