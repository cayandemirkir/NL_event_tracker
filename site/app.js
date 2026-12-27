const $=id=>document.getElementById(id), db=window.program, labels={X:'Tümü',F:'Sinema',M:'Konser',A:'Sergi',S:'Sahne'}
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
function render(){
 const {dates,clock}=calendar(new Date()),city=$('city').value,q=$('query').value.toLowerCase().trim()
 const match=e=>(city===''||e.c===+city)&&(!fav||stars.has(key(e)))
 const all=group(db.events.filter(e=>match(e)&&(!free||e.price===0)&&(e.v+' '+e.n+' '+(e.b||'')).toLowerCase().includes(q)),dates,clock,day)
 const rows=all.filter(e=>cat==='X'||cat===e.k)
 $('date').textContent=fmt(dates[0]).toLocaleUpperCase('tr')+'  /  '+clock
 $('heading').textContent=['Bugün ne var?','Yarın ne var?','Hafta sonu','Önümüzdeki 7 gün'][day]
 $('days').innerHTML=['Bugün','Yarın','Hafta sonu','7 gün'].map((l,i)=>'<button data-day="'+i+'" class="'+(day===i?'on':'')+'">'+l+'</button>').join('')
 $('cats').innerHTML=Object.entries(labels).map(([k,l])=>'<button data-cat="'+k+'" class="'+k+(cat===k?' on':'')+'">'+l+' · '+all.filter(e=>k==='X'||k===e.k).length+'</button>').join('')
 $('free').classList.toggle('on',free);$('fav').classList.toggle('on',fav)
 const states=Object.values(db.status)
 $('note').textContent=db.initial?'27 Aralık 2026 tarihli sınırlı seçki · Otomatik güncelleme henüz çalışmadı.':(Date.now()-Date.parse(db.updated)>86400000?'Eski kayıtlar · ':'')+'Son tarama '+new Date(db.updated).toLocaleString('tr-TR',{timeZone:'Europe/Amsterdam'})+' · '+states.filter(s=>s.ok).length+'/'+states.length+' kaynakta tarihli kayıt okundu. Kapsam sınırlı olabilir.'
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
 let place=e.place||e.v,src=db.status[e.source],badges=[e.lang,e.sold?'Tükendi':'',e.price===0?'Ücretsiz':e.price!=null?'€'+e.price:'',src&&!src.ok?'Önbellek':'',e.until?'Son gün '+fmt(e.until):'',e.until&&Date.parse(e.until)-Date.parse(dates[0])<604800000?'Son hafta':'',e.start&&Date.parse(dates[0])-Date.parse(e.start)<604800000?'Yeni':''].filter(Boolean)
 h+='<article id="r'+rows.indexOf(e)+'" class="'+e.k+'"><time>'+e.slots.map(s=>link(s.u,s.t)).join(' ')+(e.end?' – '+esc(e.end):'')+'</time><div>'+(e.img?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+url(e.img)+'">':'')+'<span class="tag">'+labels[e.k]+'</span> <small>'+esc(badges.join(' · '))+'</small><h3>'+link(e.u,e.n)+'</h3><p>'+esc(e.b)+'</p><footer>'+link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place+' '+cities[e.c]),place+' · '+cities[e.c]+' ↗')+link(e.u,'Program & bilet ↗')+'</footer></div>'+star(e)+'</article>'
 }}
 $('out').innerHTML=h||'<h2>Bu seçimde doğrulanmış kayıt yok</h2><p>Başka bir gün seçebilir veya aşağıdan salon programlarını açabilirsin.</p>'
 let vs=venues.filter(e=>match(e)&&(cat==='X'||cat===e.k))
 $('total').textContent='Mekânlar ve kaynak durumu · '+vs.length+' bağlantı'
 $('list').innerHTML=cities.map((c,i)=>{let a=vs.filter(e=>e.c===i);return !a.length?'':'<h2>'+c+'</h2>'+a.map(e=>{
 const s=db.status[e.k==='F'&&i!==1?'film':e.u]
 return '<div class="source">'+star(e)+link(e.u,e.v+' ↗')+' · '+labels[e.k]+'<small>'+(!s?'Doğrudan program':(s.ok?'Kayıt okundu':'Doğrulanamadı')+(s.last?' · Son başarı '+esc(s.last):'')+' · '+db.events.filter(x=>key(x)===key(e)&&e.k===x.k).length+' kayıt')+'</small></div>'
 }).join('')}).join('')
}
$('city').innerHTML='<option value="">Tüm şehirler</option>'+cities.map((c,i)=>'<option value="'+i+'">'+c+'</option>').join('')
$('query').oninput=$('city').onchange=render
document.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='sources'){$('panel').open=true;$('panel').scrollIntoView();return}
 if(b.dataset.key){let k=b.dataset.key;stars.has(k)?stars.delete(k):stars.add(k);try{localStorage.akStars=JSON.stringify([...stars])}catch{}}
 if(b.dataset.day)day=+b.dataset.day
 if(b.dataset.cat)cat=b.dataset.cat
 if(b.id==='free')free=!free
 if(b.id==='fav')fav=!fav
 render()
}
render();setInterval(render,60000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
