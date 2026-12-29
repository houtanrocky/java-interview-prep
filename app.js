const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const button=(act,body,cls='',label='',disabled=false)=>`<button data-act="${act}" class="${cls}" ${label?'aria-label="'+label+'" title="'+label+'"':''} ${disabled?'disabled':''}>${body}</button>`
const shuffle=values=>{
 const a=[...values]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const tabs={Practice:'layers',Mistakes:'circle-x',Bookmarks:'bookmark',History:'history'}
const key='java-interview-prep-public-v1'
let data={marks:[],history:[],attempts:[],dark:false},tab='Practice',detail=null,volatile=false
try{data=JSON.parse(localStorage.getItem(key))||data}catch{volatile=true}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}catch{volatile=true}
 if(volatile)$('#notice').textContent='Browser storage unavailable. Changes may be lost on reload.'
}
function selectQuestions(pool,n){
 const seen=new Set(data.attempts.map(a=>a.id))
 return shuffle(pool).sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id))).slice(0,n)
}
function session(list,label){
 return {label,index:0,time:0,items:list.map(q=>({id:q.id,order:shuffle([0,1,2,3]),pick:null,done:false}))}
}
if(!data.current){
 data.current=session([bank[0],...selectQuestions(bank.slice(1),9)],'Mixed topics')
 data.current.items[0].order=[1,0,2,3]
}
let s=data.current
const current=()=>s.items[s.index]
const state=a=>a.done?a.pick===0?'correct':'wrong':'open'
const count=(items,status)=>items.filter(a=>state(a)===status).length
const time=t=>[Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':')
function streak(){
 const days=new Set(data.attempts.map(a=>new Date(a.at).toDateString()))
 const day=new Date()
 let total=0
 if(!days.has(day.toDateString()))day.setDate(day.getDate()-1)
 while(days.has(day.toDateString())){total++;day.setDate(day.getDate()-1)}
 return total
}
function bookmark(id){
 const on=data.marks.includes(id)
 return button('mark:'+id,icon('bookmark',21),'bare mark '+(on?'marked':''),on?'Remove bookmark':'Bookmark question')
}
function meta(q){
 return `<div class="meta"><span class="tag">${icon('layers',15)}${q.topic}</span><span class="level ${q.level}">${icon('chart-no-axes-column',17)}${q.level}</span></div>`
}
function snippet(q){
 if(!q.code)return ''
 let html=q.code.split('\n').map((line,i)=>{
  const tokens=esc(line).replace(/\b(new|int|double|while|List|Integer|ArrayList|Book|Stream|System|Double|out|\d+|\w+(?=\())\b/g,(word,_,at,str)=>{
   const kind=/^(new|int|double|while)$/.test(word)?'keyword':/^\d+$/.test(word)?'number':/^[A-Z]/.test(word)?'type':str[at+word.length]==='('?'method':'out'
   return '<span class="'+kind+'">'+word+'</span>'
  })
  return '<div><i>'+ (i+1)+'</i>'+tokens+'</div>'
 }).join('')
 return `<section class="code"><div class="row"><span>${icon('coffee',16)}Java</span>${button('copy:'+q.id,icon('copy',16),'bare','Copy code')}</div><pre>${html}</pre></section>`
}
function explanation(a){
 const q=bank[a.id]
 return `<section class="feedback ${state(a)}"><b>${!a.done?'Explanation':a.pick===0?'Correct!':'Incorrect'}</b><p>${esc(q.why)}</p></section>`
}
function practice(){
 const a=current(),q=bank[a.id],n=s.items.length,open=count(s.items,'open')
 const answers=a.order.map((v,i)=>{
  const selected=a.pick===v
  const cls=a.done?v===0?'correct':selected?'wrong':'':selected?'chosen':''
  return button('pick:'+v,`<span class="letter">${'ABCD'[i]}</span><span>${esc(q.options[v])}</span>${a.done&&cls?icon(v===0?'circle-check':'circle-x',20):'<span class="radio"></span>'}`,'choice '+cls,'',a.done)
 }).join('')
 const grid=s.items.map((item,i)=>button('goto:'+i,i+1,state(item)+(s.index===i?' active':''),'Question '+(i+1)+' · '+state(item))).join('')
 return `<div class="title row"><div><h1>Practice session</h1><span class="mode">${icon('shuffle',16)}${s.label}</span></div>${button('settings',icon('sliders-horizontal')+'Session settings','outline')}</div>
 <div class="layout"><article class="card quiz">
 <div class="row progress"><strong>Question ${s.index+1} <span>of ${n}</span></strong><div class="track"><div style="width:${100*(s.index+1)/n}%"></div></div>${bookmark(q.id)}</div>
 ${meta(q)}<h2>${esc(q.prompt)}</h2>${snippet(q)}
 <div class="choices">${answers}</div>${a.done?explanation(a):''}
 <div class="actions row">${button('prev',icon('arrow-left')+'Previous','bare','',!s.index)}
 <div>${!a.done&&n>1?button('skip','Skip'+icon('skip-forward',16),'bare'):''}
 ${a.done?button(open?'next':'finish',(open?'Next question':'View results')+icon('arrow-right'),'primary'):button('check','Check answer'+icon('arrow-right'),'primary','',a.pick===null)}</div></div>
 </article>
 <aside><section class="card overview"><div class="row"><h3>Session overview</h3><span class="clock">${icon('timer',17)}<span id="time">${time(s.time)}</span></span></div>
 <div class="grid">${grid}</div>
 ${[['correct','Correct'],['wrong','Incorrect'],['open','Unanswered']].map(([k,v])=>`<div class="row stat ${k}"><span>${icon(k==='open'?'circle-dashed':k==='correct'?'circle-check':'circle-x',17)}${v}</span><b>${count(s.items,k)}</b></div>`).join('')}
 ${button('finish',icon('flag',16)+'Finish session','outline full')}</section>
 <section class="tip"><h3>${icon('lightbulb',20)}Interview tip</h3><p>${tips[s.index%tips.length]}</p><img src="study.svg" alt=""></section></aside></div>`
}
const tips=[
 'Think out loud. Explain your reasoning before choosing an answer, just like in a real interview.',
 'Give a concrete example from a project. Describe one decision you made and the trade-off it involved.',
 'Try ruling out each alternative. What would have to change for it to be correct?',
 'Check edge cases. How would your answer change with empty input, duplicates or missing values?',
 'After checking your answer, look away and explain the concept again in your own words.'
]
function review(a){
 const q=bank[a.id]
 return `<article class="card review"><div class="row">${meta(q)}${bookmark(q.id)}</div><h2>${esc(q.prompt)}</h2>${snippet(q)}
 ${a.done&&a.pick!==0?'<p>Your answer · '+esc(q.options[a.pick])+'</p>':''}
 <p><strong>Correct answer · ${esc(q.options[0])}</strong></p>${explanation({...a,pick:a.done?a.pick:0})}</article>`
}
function mistakes(){
 const map=new Map()
 for(const a of data.attempts)if(a.pick===0)map.delete(a.id);else map.set(a.id,a)
 return [...map.values()].reverse()
}
function progressReport(){
 const rows=[...new Set(bank.map(q=>q.topic))].map(topic=>{
  const pool=bank.filter(q=>q.topic===topic)
  const attempts=data.attempts.filter(a=>bank[a.id].topic===topic)
  const correct=count(attempts,'correct')
  const seen=new Set(attempts.map(a=>a.id)).size
  return '<div class="row"><span>'+topic+'</span><span>'+seen+' / '+pool.length+'</span><b>'+(attempts.length?Math.round(100*correct/attempts.length)+'%':'&mdash;')+'</b></div>'
 })
 return '<section class="card report"><div class="row"><b>Topic</b><b>Seen</b><b>Accuracy</b></div>'+rows.join('')+'</section>'
}
function library(){
 if(detail){
 const total=detail.items.length,score=count(detail.items,'correct')
 return `<div class="row title"><h1>Session results</h1>${button('History',icon('history')+'History','outline')}</div>
 <section class="card summary"><h2>${score} of ${total} correct · ${Math.round(100*score/total)}%</h2><p>${count(detail.items,'wrong')} incorrect · ${count(detail.items,'open')} unanswered · ${time(detail.time)}</p>
 ${score<total?button('retry','Retry missed','outline'):''} ${button('settings','New session'+icon('arrow-right'),'primary')}</section>
 ${detail.items.map(a=>a.done?review(a):'<article class="card review">Unanswered · '+esc(bank[a.id].prompt)+'</article>').join('')}`
 }
 const list=tab==='Mistakes'?mistakes():tab==='Bookmarks'?data.marks.map(id=>({id})):data.history
 const empty={Mistakes:'Questions you miss will appear here until you answer them correctly.',Bookmarks:'Use the bookmark icon on a question to save it here.',History:'Finish a practice session to see your results here.'}
 return `<div class="row title"><h1>${tab} (${list.length})</h1>${list.length&&tab!=='History'?button('drill','Practice all'+icon('arrow-right'),'primary'):''}</div>`+
 (tab==='History'&&data.attempts.length?progressReport():'')+(!list.length?`<section class="card empty">${icon(tabs[tab],35)}<h2>No ${tab==='History'?'sessions':tab.toLowerCase()} yet</h2><p>${empty[tab]}</p>${button('Practice','Back to practice','primary')}</section>`:
 tab==='History'?list.map((h,i)=>button('result:'+i,`<div><b>${h.label}</b><small>${new Date(h.at).toLocaleString()} · ${time(h.time)}</small></div><strong>${count(h.items,'correct')} / ${h.items.length} correct</strong>${icon('chevron-right')}`,'card history')).join(''):list.map(review).join(''))
}
function render(top=false){
 save()
 document.body.classList.toggle('dark',data.dark)
 $('header').innerHTML=`<div class="bar"><div class="brand"><span>${icon('code-xml',25)}</span>Java<span>Prep</span></div>
 <nav>${Object.entries(tabs).map(([name,i])=>button(name,icon(i)+name,tab===name?'selected':'')).join('')}</nav>
 <div class="tools"><span>${icon('flame',20)}${streak()} day streak</span>${button('theme',icon(data.dark?'sun':'moon',20),'bare','Toggle theme')}</div></div>`
 $('main').innerHTML=tab==='Practice'?practice():library()
 if(top)window.scrollTo(0,0)
}
const modal=$('dialog')
function show(title,html){
 modal.innerHTML=`<div class="row"><h2>${title}</h2>${button('close',icon('x'),'bare','Close')}</div>`+html
 modal.showModal()
}
function settings(){
 const options=list=>list.map(x=>'<option>'+x+'</option>').join('')
 show('Session settings',`<label>Topic<select id="topic">${options(["Mixed topics",...new Set(bank.map(q=>q.topic))])}</select></label>
 <label>Difficulty<select id="level">${options(['All levels','Easy','Medium','Advanced'])}</select></label>
 <label>Questions<select id="length">${options([5,10,15,20,'All'])}</select></label>
 <p id="pool"></p>${s.items.some(a=>a.done)&&!s.finished?'<p>Your current results will be saved in History.</p>':''}${button('start','Start session'+icon('arrow-right'),'primary full')}`)
 $('#length').value='10'
 updatePool()
}
function pool(){
 const topic=$('#topic').value,level=$('#level').value
 return bank.filter(q=>(topic==='Mixed topics'||topic===q.topic)&&(level==='All levels'||level===q.level))
}
function updatePool(){
 const n=pool().length
 $('#pool').textContent=Math.min(n,+$('#length').value||n)+' of '+n+' matching questions · Unseen first'
 $('[data-act=start]').disabled=!n
}
modal.onchange=updatePool
function archive(){
 if(!s.finished){
  s.finished=true
  s.at=Date.now()
  data.history.unshift(structuredClone(s))
 }
}
function begin(list,label){
 if(s.items.some(a=>a.done))archive()
 data.current=s=session(list,label)
 detail=null;tab='Practice'
 modal.close()
}
function advance(){
 const i=s.items.findIndex((a,i)=>i>s.index&&!a.done)
 s.index=i>=0?i:s.items.findIndex(a=>!a.done)
}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 const [act,num]=btn.dataset.act.split(':'),v=+num,a=current()
 let top=false
 if(act in tabs){tab=act;detail=null;top=true}
 else switch(act){
 case 'theme':data.dark=!data.dark;break
 case 'mark':data.marks=data.marks.includes(v)?data.marks.filter(id=>id!==v):[v,...data.marks];break
 case 'copy':
  try{await navigator.clipboard.writeText(bank[v].code);btn.innerHTML=icon('check');setTimeout(()=>btn.innerHTML=icon('copy',16),1500)}
  catch{show('Copy code','<textarea readonly>'+esc(bank[v].code)+'</textarea>');$('textarea').select()}
  return
 case 'pick':a.pick=v;break
 case 'check':
  if(a.done||a.pick===null)return
  a.done=true;data.attempts.push({id:a.id,pick:a.pick,done:true,at:Date.now()});break
 case 'skip':
  s.index=(s.index+1)%s.items.length;top=true;break
 case 'next':
  advance()
  top=true;break
 case 'prev':s.index--;top=true;break
 case 'goto':s.index=v;top=true;break
 case 'close':modal.close();return
 case 'settings':settings();return
 case 'start':begin(selectQuestions(pool(),+$('#length').value||bank.length),$('#topic').value);top=true;break
 case 'drill':begin(shuffle((tab==='Mistakes'?mistakes().map(a=>a.id):data.marks).map(id=>bank[id])),tab);top=true;break
 case 'retry':begin(detail.items.filter(a=>state(a)!=='correct').map(a=>bank[a.id]),'Retry missed');top=true;break
 case 'finish':
  if(count(s.items,'open')){
   show('Finish session?',`<p>Unanswered questions (${count(s.items,'open')}) will count toward the total. You can retry them from your results.</p>${button('confirm','Finish session','primary full')}`)
   return
  }
 case 'confirm':
  modal.close();archive();detail=data.history[0];tab='History'
  data.current=s=session(selectQuestions(bank,10),'Mixed topics');top=true;break
 case 'result':detail=data.history[v];top=true;break
 }
 render(top)
 if(act==='check')$('.actions').scrollIntoView({block:'nearest'})
 if(act==='pick')$('[data-act="pick:'+num+'"]').focus({preventScroll:true})
})
setInterval(()=>{
 if(tab==='Practice'&&document.hasFocus()&&!document.hidden&&!modal.open&&count(s.items,'open')){
  $('#time').textContent=time(++s.time)
  if(s.time%10===0)save()
 }
},1000)
addEventListener('pagehide',save)
render()

const requestedTopic=new URLSearchParams(location.search).get("topic")
if(bank.some(q=>q.topic===requestedTopic)){settings();$("#topic").value=requestedTopic;updatePool();history.replaceState(null,"",location.pathname)}
