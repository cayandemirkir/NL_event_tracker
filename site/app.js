const $=id=>document.getElementById(id), db=window.program, labels={X:'Tümü',F:'Sinema',M:'Konser',A:'Sergi',S:'Sahne',C:'Stand-up',W:'Workshops',O:'Diğer'}
const picked=new Set()
const selected=new Set(['0'])
let day=0,cat='X',free=false,fav=false,stars=new Set()
try{stars=new Set(JSON.parse(localStorage.akStars||'[]'))}catch{}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const url=u=>/^https?:\/\//i.test(u)?esc(u):'#'
const key=e=>e.c+'-'+e.v.toLowerCase(),fmt=d=>new Date(d+'T12:00Z').toLocaleDateString('tr-TR',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'})
function calendar(now){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(x=>[x.type,x.value]))
 const today=[parts.year,parts.month,parts.day].join('-')
 return {dates:Array.from({length:7},(_,i)=>new Date(Date.parse(today)+86400000*i).toISOString().slice(0,10)),clock:parts.hour+':'+parts.minute}
}
const weekend=d=>[0,6].includes(new Date(d).getUTCDay())
function group(events,dates,clock,mode){
 const groups=new Map()
 for(const e of events){
 let i=dates.indexOf(e.d)
 if(i<0||!(mode===3||mode===2&&weekend(e.d)||mode<2&&mode===i))continue
 if(!weekend(e.d)&&(e.end?e.end<='17:30':e.t<'17:30'))continue
 if(i===0&&(e.end?e.end<=clock:e.t<clock))continue
 const id=[e.d,e.k,key(e),e.n.toLowerCase(),e.k==='F'?'':e.t].join('|')
 if(!groups.has(id))groups.set(id,{...e,slots:[]})
 let g=groups.get(id)
 if(!g.slots.some(s=>s.t===e.t))g.slots.push(e)
 }
 return [...groups.values()].map(g=>{g.slots.sort((a,b)=>a.t.localeCompare(b.t));return {...g,t:g.slots[0].t,u:g.slots[0].u}}).sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t)||a.c-b.c)
}
const priority=new Set(venues.filter(x=>x.star).map(key))
const star=e=>'<button class="fav" aria-label="Favori mekân '+esc(e.v)+'" data-key="'+esc(key(e))+'">'+(stars.has(key(e))?'★':'☆')+'</button>'
const link=(u,t)=>'<a target="_blank" rel="noopener noreferrer" href="'+url(u)+'">'+esc(t)+'</a>'
function inRegion(e,sel){
 return !sel.size||sel.has(String(e.c))||(sel.has('tr')&&!!e.tr)
}
function changeCity(id){
 picked.clear()
 if(id==='tr'){const active=selected.has('tr');selected.clear();selected.add(active?'0':'tr');return}
 selected.delete('tr')
 if(id==='all')selected.clear()
 else if(selected.has(id))selected.delete(id)
 else selected.add(id)
}
function recent(d){let age=Date.now()-Date.parse(d.updated);return d.version===2&&age>=-300000&&age<18*3600000}
const rangeDate=s=>new Date(s).toLocaleDateString('tr-TR',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
function meta(e){
 const fields=[e.year,e.genre,e.origin,e.director?'Yönetmen · '+e.director:'',e.language?'Dil · '+e.language:'',e.start&&e.until?rangeDate(e.start)+' – '+rangeDate(e.until):''].filter(Boolean)
 return '<div class="meta">'+fields.map(t=>'<span>'+esc(t)+'</span>').join('')+(e.tr?'<span class="tr">Türkiye · '+esc(e.tr)+'</span>':'')+(e.info?link(e.info,'Film bilgisi ↗'):'')+'</div>'
}
function classify(raw){
 const e={...raw}
 if(e.c===0)e.v=({'Kunsthal Rotterdam':'Kunsthal','Kunstinstituut Melly':'Melly'})[e.v]||e.v
 if(!e.tr)e.tr=e.n.match(/(?:^|\s)(Yılbaşı|Dostlarıyla|Gecesi|Şarkıları|Türküler|Konseri|Buluşması|Türkçe|Anadolu|İstanbul|Türk Sanat Müziği|Müziği|Kültür)(?=\s|$|[.,!])/iu)?.[1]||''
 if(['M','S'].includes(e.k)&&/pub\s?quiz|pop\s?quiz|getijdengebed|\bquizavond\b/i.test(e.n)){
 e.k='O';e.genre='';e.b=/quiz/i.test(e.n)?'Bilgi yarışması':'Dua buluşması'
 }
 if(e.v==='Rotown'&&!e.via){e.sold=false;delete e.price;e.genre='';e.b='Saat ve bilet durumunu mekândan kontrol et.'}
 if(e.k==='S'&&/\b(nye|party|club|nightlife|new year.s eve)\b/i.test(e.n))e.k='O'
 return e
}
function placeButtons(safe,base,dates,clock){
 const available=new Map()
 for(const e of [...venues,...safe,...(db.leads||[])]){
 if(selected.has('tr')?!e.tr:!inRegion(e,selected))continue
 available.set(key(e),e)
 }
 const shown=group(safe.filter(base),dates,clock,day).filter(e=>cat==='X'||e.k===cat)
 const counts=new Map()
 for(const e of shown)counts.set(key(e),(counts.get(key(e))||0)+1)
 const count=e=>counts.get(key(e))||0
 const next=new Map()
 const future=Array.from({length:28},(_,i)=>new Date(Date.parse(dates[0])+86400000*i).toISOString().slice(0,10))
 for(const e of group(safe.filter(base),future,clock,3))if((cat==='X'||cat===e.k)&&!next.has(key(e)))next.set(key(e),rangeDate(e.d).replace(/ [0-9]{4}$/,''))
 const badge=e=>!count(e)&&next.has(key(e))?'<b class="next">↗ '+next.get(key(e))+'</b>':'<b>'+count(e)+'</b>'
 const el=$('options'),pos=el.scrollTop,focus=document.activeElement?.dataset?.venue
 $('placeTitle').innerHTML='Mekânlar <small>'+(picked.size?picked.size+' seçili':'Hepsi')+'</small>'
 let html='<button data-venue="*" class="reset" aria-pressed="'+(!picked.size)+'">Tüm mekânlar<b>'+shown.length+'</b></button>'
 for(const [i,name] of cities.entries()){
 const list=[...available.values()].filter(e=>e.c===i).sort((a,b)=>Number(!!count(b))-Number(!!count(a))||a.v.localeCompare(b.v,'nl'))
 if(!list.length)continue
 html+='<h4>'+name+'</h4>'+list.map(e=>'<button class="'+(count(e)?'':'quiet')+'" data-venue="'+esc(key(e))+'" aria-pressed="'+picked.has(key(e))+'">'+esc(e.v)+badge(e)+'</button>').join('')
 }
 el.innerHTML=html;el.scrollTop=pos
 if(focus)[...(el.children||[])].find(x=>x.dataset.venue===focus)?.focus({preventScroll:true})
}
// VIEW
function render(){
 const {dates,clock}=calendar(new Date()),q=$('query').value.toLowerCase().trim()
 const match=e=>inRegion(e,selected)&&(!fav||stars.has(key(e)))
 const fresh=recent(db)
 const safe=fresh?db.events.filter(e=>db.status[e.source]?.ok&&!e.manual).map(classify):[]
 if(fresh)for(const e of window.checkedListings||[]){
 const ref=venues.find(v=>key(v)===key(e))
 if(!ref||db.status[ref.u]?.ok||!recent({version:2,updated:e.checked}))continue
 if(safe.some(x=>key(x)===key(e)&&x.d===e.d&&x.t===e.t&&(e.k!=='F'||x.n.toLowerCase().replace(/\s*\(\d{4}\)$/,'')===e.n.toLowerCase().replace(/\s*\(\d{4}\)$/,''))))continue
 safe.push({...e,via:'Elle kontrol · '+new Date(e.checked).toLocaleString('tr-TR',{timeZone:'Europe/Amsterdam',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})})
 }
 const base=e=>(!e.trOnly||selected.has('tr'))&&match(e)&&(!free||e.price===0)&&[e.v,e.n,e.b,e.genre,e.director,e.origin,e.year,e.tr].join(' ').toLowerCase().includes(q)
 placeButtons(safe,base,dates,clock)
 const eligible=e=>base(e)&&(!picked.size||picked.has(key(e)))
 const all=group(safe.filter(eligible),dates,clock,day)
 const rows=all.filter(e=>cat==='X'||cat===e.k)
 $('date').textContent=fmt(dates[0]).toLocaleUpperCase('tr')+'  /  '+clock
 $('heading').textContent=['Bugün ne var?','Yarın ne var?','Hafta sonu','Önümüzdeki 7 gün'][day]
 const short=d=>rangeDate(d).replace(/ [0-9]{4}$/,'')
 const spans=[short(dates[0]),short(dates[1]),dates.filter(weekend).map(short).join(' · '),short(dates[0])+' – '+short(dates[6])]
 $('days').innerHTML=['Bugün','Yarın','Hafta sonu','7 gün'].map((l,i)=>'<button data-day="'+i+'" class="'+(day===i?'on':'')+'" aria-pressed="'+(day===i)+'">'+l+'<small>'+spans[i]+'</small></button>').join('')
 $('cats').innerHTML=Object.entries(labels).map(([k,l])=>'<button data-cat="'+k+'" class="'+k+(cat===k?' on':'')+'">'+l+' · '+all.filter(e=>k==='X'||k===e.k).length+'</button>').join('')
 $('free').classList.toggle('on',free);$('fav').classList.toggle('on',fav)
 $('city').innerHTML=['Tüm şehirler',...cities,'Türkiye'].map((l,i)=>{
 const id=i===0?'all':i===cities.length+1?'tr':String(i-1),active=i===0?!selected.size:selected.has(id)
 return '<button aria-pressed="'+active+'" class="'+(active?'on':'')+'" data-city="'+id+'">'+(active&&i?'✓ ':'')+l+'</button>'
 }).join('')
 const states=Object.values(db.status).filter(x=>!x.feed)
 const feeds=Object.entries(db.status).filter(([,x])=>x.feed)
 const weekly=group(safe.filter(e=>!e.trOnly),dates,clock,3)
 const extra=weekly.filter(e=>e.via&&!e.checked).length,checked=weekly.filter(e=>e.checked).length
 const supported=new Set(venues.filter(x=>x.k!=='F'&&db.status[x.u]&&!db.status[x.u].ok&&weekly.some(e=>e.via&&!e.checked&&key(e)===key(x))).map(x=>x.u)).size
 const miss=states.filter(x=>!x.ok)
 const stamp=new Date(db.updated).toLocaleString('tr-TR',{timeZone:'Europe/Amsterdam'})
 $('note').innerHTML=(fresh?'Son tarama '+stamp+' · '+weekly.length+' etkinlik · '+new Set(weekly.map(key)).size+' mekân · '+extra+' ek ajanda kaydı'+(checked?' · '+checked+' elle kontrol edilen kayıt':'')+' (7 gün, tüm şehirler). <br>'+miss.length+'/'+states.length+' ana kaynaktan doğrudan kayıt alınamadı. Bunların '+supported+' tanesi için ek ajandada etkinlik bulundu. ':'Güncel veri yok. Eski kayıtlar gizlendi. Son tarama '+stamp+'. ')+'<button id="warnings">Mekânları kontrol et ↘</button>'+(selected.has('tr')?' <br>Türkiye · Tüm şehirler taranır. Türkçe seanslarda altyazı bilgisini kontrol et.':'')
 const rank=e=>e.c*4-(stars.has(key(e))?40:0)-(priority.has(key(e))?2:0)
 const picks=[],seen=new Set()
 for(const e of rows.filter(e=>!e.sold).sort((a,b)=>a.d.localeCompare(b.d)||rank(a)-rank(b))){
 if(seen.has(key(e))||picks.some(x=>x.n===e.n))continue
 seen.add(key(e));picks.push(e);if(picks.length===3)break
 }
 let h=picks.length?'<h2>Öne çıkanlar</h2><div id="picks">'+picks.map(e=>'<a class="'+e.k+'" href="#r'+rows.indexOf(e)+'"><small>'+fmt(e.d)+' · '+e.t+'</small><b>'+esc(e.n)+'</b>'+esc(e.v)+' · '+cities[e.c]+'</a>').join('')+'</div>':''
 for(const d of dates)for(const art of [false,true]){
 let part=rows.filter(e=>e.d===d&&(e.k==='A')===art)
 if(!part.length)continue
 h+='<h2>'+fmt(d)+(art?' · Sergiler':'')+'</h2>'
 for(const e of part){
 let place=e.place||e.v,src=db.status[e.source],badges=[e.via,e.lang,e.sold?'Tükendi':'',e.price===0?'Ücretsiz':e.price!=null?'€'+e.price:'',src&&!src.ok?'Önbellek':'',e.until&&Date.parse(e.until)-Date.parse(dates[0])<604800000?'Son hafta':'',e.start&&Date.parse(dates[0])-Date.parse(e.start)<604800000&&e.start<=dates[0]?'Yeni':''].filter(Boolean)
 h+='<article id="r'+rows.indexOf(e)+'" class="'+e.k+'"><time>'+e.slots.map(s=>link(s.u,s.t)).join(' ')+(e.end?' – '+esc(e.end):'')+'</time><div>'+(e.img?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+url(e.img)+'">':'')+'<span class="tag">'+labels[e.k]+'</span> <small>'+esc(badges.join(' · '))+'</small><h3>'+link(e.u,e.n)+'</h3>'+meta(e)+'<p>'+esc(e.b)+'</p><footer>'+link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place+' '+cities[e.c]),place+' · '+cities[e.c]+' ↗')+link(e.u,'Program & bilet ↗')+'</footer></div>'+star(e)+'</article>'
 }}
 $('out').innerHTML=h||'<h2>Bu seçimde doğrulanmış kayıt yok</h2><p>Başka bir gün seçebilir veya aşağıdan salon programlarını açabilirsin.</p>'
 const blocked=venues.filter(e=>picked.has(key(e))&&db.status[e.u]?.reason?.startsWith('HTTP'))
 if(blocked.length)$('out').innerHTML='<div class="venueHint">Otomatik erişim başarısız. Program eksik olabilir. '+blocked.map(e=>link(db.status[e.u].url||e.u,e.v+' ↗')).join(' · ')+'</div>'+$('out').innerHTML
 if(!selected.has('tr')&&(picked.size||cat==='C'||cat==='W')){
 const future=Array.from({length:28},(_,i)=>new Date(Date.parse(dates[0])+86400000*i).toISOString().slice(0,10))
 const later=group(safe.filter(e=>eligible(e)&&e.d>dates[6]&&(cat==='X'||cat===e.k)),future,clock,3)
 if(later.length)$('out').innerHTML+='<div class="moreTR"><h2>7 günden sonra · Yaklaşan etkinlikler</h2>'+later.map(e=>link(e.u,fmt(e.d)+' · '+e.t+' · '+e.n+' — '+e.v+' · '+labels[e.k]+' ↗')).join('')+'</div>'
 }
 if(selected.has('tr')){
 const horizon=Array.from({length:93},(_,i)=>new Date(Date.parse(dates[0])+86400000*i).toISOString().slice(0,10))
 const visible=e=>eligible(e)&&(cat==='X'||e.k===cat)
 const later=group(safe.filter(visible),horizon,clock,3).filter(e=>!rows.some(x=>x.d===e.d&&key(x)===key(e)&&x.n===e.n))
 const leads=fresh?(db.leads||[]).filter(e=>e.d>dates[0]&&db.status[e.source]?.ok&&visible(e)):[]
 const links=a=>a.map(e=>link(e.u,fmt(e.d)+' · '+(e.slots?.map(x=>x.t).join(' / ')||'Saat teyitsiz')+' · '+e.n+' — '+e.v+', '+cities[e.c]+' · '+(e.via||'Mekân')+' ↗')).join('')
 $('out').innerHTML+='<div class="moreTR">'+(later.length?'<h2>Türkiye · Diğer tarihler</h2>'+links(later):'')+(leads.length?'<h2>Hafta sonu · Saati kontrol et</h2>'+links(leads):'')+link('https://www.turksagenda.nl/','Turksagenda programı ↗')+'</div>'
 }
 let vs=venues.filter(e=>(selected.has('tr')||match(e))&&(cat==='X'||cat===e.k))
 $('total').textContent='Mekânlar ve kaynak durumu · '+vs.length+' bağlantı'
 $('list').innerHTML=cities.map((c,i)=>{let a=vs.filter(e=>e.c===i);return !a.length?'':'<h2>'+c+'</h2>'+a.map(e=>{
 const s=db.status[e.u]||(e.k==='F'?db.status.film:null)
 const records=safe.filter(x=>dates.includes(x.d)&&key(x)===key(e)&&(e.k===x.k||['Dokhuis','Amare','De Doelen'].includes(e.v)))
 const count=records.length
 const via=[...new Set(records.map(x=>x.via).filter(Boolean))].join(', ')
 const state=!fresh?'Tarama süresi doldu':!s?'Kaynak taranmadı':!s.ok?s.reason||'Veri doğrulanamadı':!count?(safe.some(x=>key(x)===key(e)&&x.d>dates[6])?'Program okundu · 7 günden sonra kayıt var':'Bu mekân için doğrulanmış kayıt yok'):count+' kayıt · '+(s===db.status.film?'Expat Cinema':'Son tarama')
 return '<div class="source '+(count?'good':'bad')+'">'+star(e)+link(s?.url&&s!==db.status.film?s.url:e.u,e.v+' ↗')+' · '+labels[e.k]+'<small>'+esc(state)+(via?' · Tüm kaynaklarda '+count+' kayıt · '+esc(via):'')+(s?.last?' · Kaynakta son başarı '+esc(s.last):'')+'</small></div>'
 }).join('')}).join('')
 if(feeds.length)$('list').innerHTML+='<h2>Ek ajandalar</h2>'+feeds.map(([u,x])=>'<div class="source '+(x.ok&&fresh?'good':'bad')+'">'+link(u,x.feed+(x.feed==='Theater.nl'?(u.includes('/amare')?' · Amare':' · De Doelen'):''))+' · '+esc(!fresh?'Süresi doldu':x.reason||'Kayıt okundu')+'</div>').join('')
}
$('query').oninput=render
document.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.venue){
 const v=b.dataset.venue
 if(v==='*')picked.clear()
 else if(picked.has(v))picked.delete(v)
 else picked.add(v)
 }
 if(b.dataset.city)$('options').scrollTop=0
 if(b.dataset.city)changeCity(b.dataset.city)
 if(b.id==='sources'||b.id==='warnings'){$('panel').open=true;$('panel').scrollIntoView();return}
 if(b.dataset.key){let k=b.dataset.key;stars.has(k)?stars.delete(k):stars.add(k);try{localStorage.akStars=JSON.stringify([...stars])}catch{}}
 if(b.dataset.day)day=+b.dataset.day
 if(b.dataset.cat)cat=b.dataset.cat
 if(b.id==='free')free=!free
 if(b.id==='fav')fav=!fav
 render()
}
async function refresh(){
 if(location.protocol!=='file:')try{
 const r=await fetch('data.js?at='+Math.floor(Date.now()/300000),{cache:'no-store'})
 if(r.ok){
 const payload=await r.text()
 if(payload.startsWith('window.program=')){
 const next=JSON.parse(payload.slice(15))
 if(next.version===2&&next.updated>db.updated&&Array.isArray(next.events)&&next.status)Object.assign(db,next)
 }
 }
 }catch{}
 render()
}
refresh();setInterval(render,60000);setInterval(refresh,900000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
