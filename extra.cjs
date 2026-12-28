const {tags,music,turkey,comedy}=require('./enrich.cjs')
const {cities,venues}=require('./site/venues.js')
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/^(het|de|the) /,'').replace(/[^a-z0-9]/g,'')
const cancelled=/geannuleerd|cancelled|afgelast|verplaatst|postponed|eventcancel/i
const time=/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/
const months='januari februari maart april mei juni juli augustus september oktober november december'.split(' ')
function agenda(row,c,dates){
 let {n,v,u,text}=row
 const d=u?.match(/(20\d\d-\d\d-\d\d)\/?(?:[?#].*)?$/)?.[1],t=text.match(time)?.[0].padStart(5,'0')
 if(!n||!v||!t||!dates.includes(d)||cancelled.test(text)||/rondleiding|filmvertoning/i.test(text))return
 if(c===1&&/sl.pstick/i.test(text)&&['2026-12-28','2026-12-29'].includes(d))return
 let k=/\/concert\/|concert|livemuziek/i.test(u+' '+text)?'M':'S'
 if(/comedy|stand[ -]?up/i.test(text)){
 if(!comedy(text,{k:'C'}))return
 k='C'
 }
 if(require('./direct.cjs').workshop.test(text))k='W'
 const tr=turkey(text)||text.match(/KÖFN|DJ Denden|Hüsnü Arkan/iu)?.[0]||''
 return {n,v,c,u,t,d,k,tr,lang:k==='C'?'İngilizce':'',sold:/uitverkocht|sold out/i.test(text),genre:k==='M'?tags(text,music):''}
}
function rows(){
 return [...document.querySelectorAll('article.live-row,.aday li.ar')].map(el=>{
 const a=el.querySelector('h3 a,.ati a,a[href*="/live/concert/"]')
 const text=el.innerText.trim()
 const v=el.querySelector('a[href*="/podium/"]')?.innerText.trim()||text.split('\n').find(l=>l.includes(' · ')&&/\d\d:\d\d/.test(l))?.split(' · ')[0]
 return {n:a?.innerText.trim(),u:a?.href,v,text}
 })
}
function filmGrid(){return [...document.querySelectorAll('h3,h4')].flatMap(h=>h.tagName==='H3'?['@'+h.innerText.trim()]:['#'+h.innerText.trim(),...h.parentElement.innerText.trim().split('\n').slice(1)])}
function cinema(lines,dates,u,n){
 const out=[],days='zo ma di wo do vr za'.split(' ')
 let c=-1,v,d
 for(const raw of lines){
 const s=raw.trim()
 if(!s)continue
 if(s.startsWith('@')||cities.includes(s)){c=cities.indexOf(s.replace(/^@/,''));v=d=null;continue}
 if(c<0)continue
 if(s.startsWith('#')){v=s.slice(1);d=null;continue}
 if(/^(pathé|pathe|vue |kinepolis|cinema |kinopolis|the movies|kriterion|filmhuis|bioscoop |cinemajestic)/i.test(s)){v=s;d=null;continue}
 const token=s.toLowerCase()
 if(token==='vandaag'||token==='morgen'){d=dates[Number(token==='morgen')];continue}
 const idx=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'].indexOf(token)
 if(idx>=0){d=dates.find(x=>new Date(x).getUTCDay()===idx);continue}
 const day=s.toLowerCase().match(/^(vandaag|morgen|maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag)?\s*(ma|di|wo|do|vr|za|zo)\b/)
 if(day){
 d=dates.find(x=>days[new Date(x).getUTCDay()]===day[2])
 if(day[1]==='vandaag'&&d!==dates[0])return []
 }else if(!time.test(s)){if(/^[\p{L} ]+$/u.test(s)&&s.length>2)v=d=null;continue}
 if(v&&d)for(const m of s.matchAll(/\b\d\d:\d\d\b/g))out.push({c,d,t:m[0],v,n,u,k:'F',tr:'Türkçe',trOnly:true,lang:'Türkçe · EN altyazı teyitsiz'})
 }
 return out
}
async function visit(page,url){
 const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:16000})
 if(!r?.ok())throw Error('HTTP '+r?.status())
}
async function turks(page,ym,dates){
 const cards=await page.evaluate(()=>[...document.querySelectorAll('article.event-card-modern')].map(a=>({n:a.querySelector('h3')?.innerText.trim(),u:a.querySelector('a')?.href,text:a.innerText.trim()})))
 const out=[]
 for(const {n,u,text} of cards){
 const line=text.split('\n').find(l=>cities.some(x=>l.trim().endsWith(', '+x)))
 const num=text.match(/^(\d{1,2})\s+([a-z]{3})/i)
 if(!line||!num||!n||!u||!months[+ym.slice(5)-1].startsWith(num[2].toLowerCase())||/stand.up|komedi|comedy|cabaret/i.test(text))continue
 const d=ym+'-'+num[1].padStart(2,'0'),v=line.slice(0,line.lastIndexOf(',')).trim(),c=cities.indexOf(line.split(', ').pop().trim())
 if(d<dates[0]||c<0||!v||new URL(u).hostname!==new URL(page.url()).hostname)continue
 try{
 await visit(page,u)
 const body=await page.innerText('body')
 if(cancelled.test(body)||/stand.up|comedy|cabaret|iptal edildi/i.test(n))continue
 const t=(body.match(/(?:aanvang|start|begint|saat|tijd)\s*:?\s*(\d{1,2}[:.]\d\d)/i)||body.match(/(\d{1,2}[:.]\d\d)\s*uur/i))?.[1]?.replace('.',':').padStart(5,'0')
 const k=/theater|tiyatro|toneel|musical/i.test(n+' '+body.slice(0,1200))&&!/concert|konser/i.test(n)?'S':'M'
 if(t&&time.test(t))out.push({c,d,t,n,v,u,k,tr:'Turksagenda',genre:k==='M'?tags(n,music):''})
 else if([0,6].includes(new Date(d).getUTCDay()))out.push({c,d,n,v,u,k,tr:'Turksagenda',unknown:true})
 }catch(err){console.warn(n,err.message.slice(0,50))}
 }
 return out
}
function merge(events,e){
 if(/^Amare \(/.test(e.v))e.v='Amare'
 if(['Amare','De Doelen'].includes(e.v)&&events.some(a=>a.c===e.c&&a.d===e.d&&norm(a.v)===norm(e.v)&&a.t===e.t&&!a.via&&a.n.toLowerCase().includes(e.n.toLowerCase())))return
 const venue=venues.find(x=>x.c===e.c&&norm(x.v)===norm(e.v))
 if(venue)e.v=venue.v
 const prior=events.find(a=>a.c===e.c&&a.d===e.d&&norm(a.v)===norm(e.v)&&
 (!a.t||!e.t||a.t===e.t)&&(norm(a.n)===norm(e.n)||norm(a.n).slice(0,12)===norm(e.n).slice(0,12)))
 if(!prior)events.push(e)
 else {prior.tr||=e.tr;prior.genre||=e.genre;prior.sold||=e.sold}
}
async function extra(browser,db,dates){
 const jobs=[]
 cities.forEach((city,c)=>{
 const slug=city.toLowerCase().replaceAll(' ','-')
 for(const [name,url] of [['Sonus','https://sonusmag.nl/live/stad/'+slug+'/'],['ShowRadar','https://showradar.nl/agenda/'+slug]]){
 jobs.push({name:name+' · '+city,url,read:async page=>(await page.evaluate(rows)).map(r=>agenda(r,c,dates)).filter(Boolean)})
 }
 })
 for(let i=0;i<3;i++){
 const dt=new Date(dates[0].slice(0,7)+'-01')
 dt.setUTCMonth(dt.getUTCMonth()+i)
 const ym=dt.toISOString().slice(0,7)
 jobs.push({name:'Turksagenda · '+ym,url:'https://www.turksagenda.nl/uitgaan/'+months[dt.getUTCMonth()]+'/'+ym.slice(0,4),read:p=>turks(p,ym,dates)})
 }
 const catalog='https://www.filmladder.nl/films/nu-in-de-bioscoop'
 jobs.push({name:'Filmladder · Türk filmleri',url:catalog,read:async p=>{
 const links=await p.evaluate(()=>[...new Set([...document.links].map(a=>a.href).filter(u=>/^https:\/\/www\.filmladder\.nl\/film\/[^/]+-\d{4}$/.test(u)))])
 const titles=['Aile Arasında 2']
 try{
 await visit(p,'https://www.turksagenda.nl/turkse-films')
 titles.push(...await p.evaluate(()=>[...document.querySelectorAll('h3')].map(a=>a.innerText.trim())))
 }catch(err){console.warn('Film catalog',err.message.slice(0,60))}
 const matches=new Map([['https://www.filmladder.nl/film/aile-arasinda-2-2026','Aile Arasında 2']])
 for(const n of titles){
 const slug=norm(n.replaceAll('ı','i'))
 if(slug.length<6)continue
 const found=links.filter(u=>norm(u.split('/').pop().slice(0,-5))===slug)
 if(found.length===1)matches.set(found[0],n)
 }
 const out=[]
 for(const [url,n] of matches){
 const film=url+'/bioscopen'
 try{
 await visit(p,film)
 const lines=await p.evaluate(filmGrid)
 if(!lines.some(l=>/^vandaag/i.test(l.trim())))console.warn('Film grid',n,lines.slice(0,8))

 if(!lines.some(l=>/^vandaag/i.test(l.trim())))continue
 const known=n==='Aile Arasında 2'?{director:'Ozan Açıktan',genre:'Komedi'}:{lang:'EN altyazı teyitsiz',tr:'Turksagenda'}
 out.push(...cinema(lines,dates,film,n).map(x=>({...x,year:url.slice(-4),...known})))
 }catch(err){console.warn(n,err.message.slice(0,70))}
 }
 return out
 }})
 const queue=jobs.slice()
 async function work(){
 while(queue.length){
 const j=queue.shift(),page=await browser.newPage({locale:'nl-NL',timezoneId:'Europe/Amsterdam'})
 await page.route('**/*',r=>['font','image','media'].includes(r.request().resourceType())?r.abort():r.continue())
 try{await visit(page,j.url);j.events=await j.read(page)}
 catch(err){j.reason=err.message.startsWith('HTTP')?err.message:'Erişim veya okuma hatası';console.warn(j.name,err.message.slice(0,100))}
 finally{await page.close()}
 }
 }
 await Promise.all(Array.from({length:4},work))
 db.leads=[]
 for(const {name,url,events=[],reason} of jobs){
 console.log(name,events.length)
 db.status[url]={feed:name,ok:!!events.length,reason:reason||(!events.length?'Uygun kayıt okunamadı':'')}
 for(const e of events)merge(e.unknown?db.leads:db.events,{...e,source:url,via:name.split(' · ')[0]})
 }
}
module.exports={filmGrid,extra,agenda,cinema,merge}
