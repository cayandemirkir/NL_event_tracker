const {direct,pages,regional,cityFeeds,workshop}=require('./direct.cjs')
const {tags,music,turkey,comedy,artSites,exhibitions,enrich}=require('./enrich.cjs')
const fs=require('node:fs')
const {cities,venues}=require('./site/venues.js')
const file='site/data.js'
const old=JSON.parse(fs.readFileSync(file,'utf8').split(/^window.program=/)[1])
const now=new Date(), zone='Europe/Amsterdam'
const date=d=>d.toLocaleDateString('sv-SE',{timeZone:zone})
const dates=Array.from({length:7},(_,i)=>new Date(Date.parse(date(now)+'T12:00Z')+i*86400000).toISOString().slice(0,10))
const month='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function dayOf(s){
 let iso=s.match(/\b(20\d\d-\d\d-\d\d)/)
 if(iso)return iso[1]
 let m=s.toLowerCase().match(/\b(\d{1,2})\s+(jan|feb|maa|mrt|mar|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?(?:\s+(20\d\d)\b)?/)
 if(!m)return
 let mon=month.indexOf(({maa:'mar',mrt:'mar',mei:'may',okt:'oct'})[m[2]]||m[2])+1
 return dates.find(d=>+d.slice(5,7)===mon&&+d.slice(8)===+m[1]&&(!m[3]||d.startsWith(m[3])))
}
function screenings(rows){
 let d,events=[]
 for(let a of rows){
 if(a.heading){d=dayOf(a.heading);continue}
 const m=a.text.match(/(\d\d:\d\d)/)
 const c=cities.findIndex(x=>a.text.endsWith(', '+x))
 if(!d||!m||c<0)continue
 let v=venues.filter(x=>x.c===c&&x.k==='F').find(x=>a.text.toLowerCase().endsWith((x.v+', '+cities[c]).toLowerCase()))?.v
 if(!v)v=a.text.split(/\(\d{4}\)/).pop().split(', ')[0].slice(-50)
 events.push({c,d,t:m[1],v,n:a.name,u:a.href,k:'F',lang:'EN altyazı',tr:turkey(a.name),info:a.info,year:a.text.match(/\((\d{4})\)/)?.[1]||''})
 }
 return events
}
function extract(){
 const docs=[]
 function walk(o){
 if(!o||typeof o!=='object')return
 if(o.startDate&&o.name&&/Event|Screening|Theater|Concert|Festival/i.test(String(o['@type'])))docs.push(o)
 for(const x of Object.values(o))walk(x)
 }
 for(const s of document.querySelectorAll('script[type="application/ld+json"]'))try{walk(JSON.parse(s.textContent))}catch{}
 const links=[]
 for(const a of document.querySelectorAll('a[href]')){
 if(!/^https?:/.test(a.href)||a.hostname!==location.hostname)continue
 let el=a
 for(let i=0;i<6&&el;i++,el=el.parentElement){
 const text=el.innerText?.trim()||''
 if(text.length>750)break
 const heading=el.querySelector('h2,h3,h4,h5')?.innerText?.trim()
 const dt=el.querySelector('time[datetime]')?.dateTime||''
 const name=heading||a.innerText.trim().split('\n').find(x=>x.length>5&&!/^(tickets|meer info|bestel|lees meer)/i.test(x))
 if(!name||!/(\d{1,2}[:.]\d{2})/.test(text+' '+dt)||!/(\d{1,2}\s+[a-z]{3}|20\d\d-\d\d-\d\d)/i.test(text+' '+dt))continue
 if(el.querySelectorAll('h2,h3,h4,h5').length>1)break
 links.push({name,text,dt,url:a.href,image:el.querySelector('img')?.src});break
 }
 }
 return {docs,links,body:document.body.innerText.slice(0,35000),title:document.title}
}
function normalize(o,s){
 const txt=[o.name,o.text,o.description,o.eventStatus].join(' ')
 if(/geannuleerd|cancelled|afgelast|verplaatst|postponed/i.test(txt))return []
 let raw=String(o.startDate||o.dt||''),d=dayOf(raw)||dayOf(o.text||''),t=raw.match(/T(\d\d:\d\d)/)?.[1]
 if(t&&/(Z|[+-]\d\d:?\d\d)$/.test(raw)){
 const dt=new Date(raw)
 if(!isNaN(dt)){d=date(dt);t=dt.toLocaleTimeString('sv-SE',{timeZone:zone}).slice(0,5)}
 }
 if(!t)t=o.text?.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/)?.[0]?.replace('.',':').padStart(5,'0')
 let k=s.k
 if(/theater|cabaret|dans\b|ballet|opera\b|musical\b|toneel/i.test(txt))k='S'
 if(/MusicEvent|concert\b|muziek\b/i.test(txt+' '+o['@type']))k='M'
 if(/ScreeningEvent/.test(o['@type'])||s.k==='F')k='F'
 if(s.k==='C'||/stand[ -]?up|comedy night/i.test(txt)){
 if(!comedy(txt+' '+(o.inLanguage==='en'?'ENG':o.inLanguage||''),s))return []
 k='C'
 }
 const sub=/eng(?:els|lish)?[ -](?:ondertit|sub)/i.test(txt+JSON.stringify(o.subtitleLanguage||''))
 const spoken=/^(en|eng|english|engels)(-|$)/i.test(o.inLanguage||'')||/(?:taal|gesproken|language)\s*:?\s*(engels|english)|engels gesproken/i.test(txt)
 if(workshop.test(o.name))k='W'
 if(k==='F'&&!sub&&!spoken)return []
 const until=o.endDate?.slice?.(0,10)
 const offer=[o.offers].flat()[0]||{}
 const img=[o.image].flat()[0]
 const base={tr:turkey(txt),genre:k==='M'?tags(txt,music):'',c:s.c,k,v:s.v,place:o.location?.name||s.v,n:String(o.name).trim().slice(0,150),u:new URL(o.url||s.u,s.u).href,
 img:typeof img==='string'?img:img?.url,lang:k==='C'?'İngilizce':k==='F'?sub?'EN altyazı':'İngilizce':'',sold:/soldout|uitverkocht|sold out/i.test(txt+offer.availability),
 price:offer.priceCurrency==='EUR'&&/^\d+(\.\d+)?$/.test(offer.price)?Number(offer.price):/gratis entree|free admission/i.test(txt)?0:undefined,
 b:/jazz/i.test(txt)?'Caz konseri':/orkest|orchestra/i.test(txt)?'Orkestra konseri':/stand.up/i.test(txt)?'Stand-up gösterisi':/ballet/i.test(txt)?'Bale gösterisi':/kamermuziek/i.test(txt)?'Oda müziği':/cabaret/i.test(txt)?'Kabare':/documentary|documentaire/i.test(txt)?'Belgesel':''}
 if(s.k==='A'&&until&&d&&until>d){
 // Only expand exhibitions if daily opening hours are explicitly supplied.
 const specs=[o.location?.openingHoursSpecification].flat().filter(Boolean)
 return dates.flatMap(x=>specs.filter(h=>x>=d&&x<=until&&(!h.validFrom||x>=h.validFrom)&&(!h.validThrough||x<=h.validThrough)&&String(h.dayOfWeek).includes(new Date(x).toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}))&&h.closes>h.opens).map(h=>({...base,d:x,t:h.opens.slice(0,5),end:h.closes.slice(0,5),start:d,until})))
 }
 if(!dates.includes(d)||!t||t==='00:00')return []
 return [{...base,d,t}]
}
async function scan(page,s){
 async function visit(u){
 const r=await page.goto(u,{waitUntil:'domcontentloaded',timeout:22000})
 if(!r?.ok())throw Error(String(r?.status()))
 await page.waitForTimeout(1400)
 }
 await visit(pages[s.v]||artSites[s.v]?.[0]||({Rotown:'https://www.rotown.nl/',Musicon:'https://musicon.nl/'})[s.v]||s.u)
 if(s.feed)return regional(page,s,dates)
 if(pages[s.v])return direct(page,s,dates)
 if(s.v==='Expat Cinema'){
 await page.waitForSelector('a[aria-label^="Open screening"]',{state:'attached',timeout:12000})
 return screenings(await page.evaluate(()=>Array.from(document.querySelectorAll('h3,a[aria-label^="Open screening"]'),a=>a.tagName==='H3'?{heading:a.textContent}:{text:a.parentElement.textContent.trim(),info:Array.from(a.parentElement.querySelectorAll('a[href]')).find(x=>x.hostname===location.hostname&&x.pathname.startsWith('/movie/'))?.href,name:a.ariaLabel.replace(/^Open screening for /,''),href:a.href})))
 }
 if(s.k==='A'&&artSites[s.v])return exhibitions(page,s,dates)
 const data=await page.evaluate(extract)
 let events=[]
 for(const o of [...data.docs,...data.links])try{events.push(...normalize(o,s))}catch{}
 if(s.v==='Theater aan de Schie'){
 const cards=await page.evaluate(()=>Array.from(document.querySelectorAll('a[href*="/voorstelling/"]'),a=>{
 let el=a
 while(el&&!/\d\d[.:]\d\d uur/.test(el.innerText))el=el.parentElement
 return {text:el?.innerText||'',url:a.href}
 }))
 for(let o of cards){
 let lines=o.text.split('\n').map(l=>l.trim()).filter(Boolean)
 if(lines.length>15||!dayOf(lines[0]||''))continue
 let name=lines[1];if(!name)continue
 events.push(...normalize({...o,name,location:{name:o.text.includes('Wennekerpand')?'Wennekerpand':s.v}},s))
 }
 }
 if(s.k==='C'){
 const cards=await page.evaluate(()=>Array.from(document.querySelectorAll('a[href]'),a=>{
 let node=a
 for(let i=0;i<6&&node;i++,node=node.parentElement){
 const text=node.innerText||''
 if(text.length>550)break
 if(/\d{1,2}[:.]\d{2}/.test(text)&&/\d{1,2} [a-z]{3}/i.test(text)&&/english|\beng\b|engels/i.test(text))return {url:a.href,text,name:node.querySelector('h2,h3,h4')?.innerText}
 }
 }).filter(Boolean))
 for(const o of cards){
 let lines=o.text.split('\n').map(l=>l.trim()).filter(Boolean)
 if(!/^https?:/.test(o.url))continue
 if(s.v==='That Comedy Thing'){
 o.name=lines.find(l=>/English Comedy|Stand.up|Comedy in English/i.test(l))
 o.location={name:lines.find(l=>l.includes(' · ')&&!/\d+:/.test(l))?.split(' · ')[0]||s.v}
 }
 if(!o.name||/^(tickets?|more info|info & tickets|get tickets)$/i.test(o.name))continue
 events.push(...normalize(o,s))
 }
 }
 return events
}
async function main(){
 const browser=await require('playwright').chromium.launch()
 const queue=[...cityFeeds,{v:'Expat Cinema',u:'https://www.expatcinema.com/',id:'film'},...venues.filter((s,i)=>s.k!=='F'||s.c===1||pages[s.v]).filter((s,i,a)=>a.findIndex(x=>x.u===s.u)===i)]
 const db={version:2,updated:now.toISOString(),events:[],status:{}}
 async function worker(){
 while(queue.length){
 const s=queue.shift(),id=s.id||s.u,page=await browser.newPage({timezoneId:zone,locale:'nl-NL'})
 await page.route('**/*',r=>['font','image','media'].includes(r.request().resourceType())?r.abort():r.continue())
 let events=[],reason=''
 try{events=await scan(page,s)}catch(e){reason=/^\d{3}$/.test(e.message)?'HTTP '+e.message:/timeout/i.test(e.message)?'Zaman aşımı':'Erişim veya okuma hatası';console.warn(s.v,e.message.slice(0,100))}
 finally{await page.close()}
 events=events.filter(e=>(dates.includes(e.d)||((s.feed==='Theater.nl'||['Comedy Club Haug','Dokhuis'].includes(s.v))&&e.d>=dates[0]))&&!(/^(ma|di|wo|do|vr|za|zo)\s+\d{1,2}\s+[a-z]{3,}(?:\s+\d+)?$/i.test(e.n.trim()))&&e.n&&/^https?:/.test(e.u)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(e.t)&&
 (e.k!=='A'||(e.start&&e.until&&e.end))&&(e.k!=='C'||e.lang==='İngilizce'))
 const ok=events.length>0
 db.status[id]={ok,feed:s.feed,url:pages[s.v]||s.u,reason:ok?'':reason||(s.k==='A'?'Sergi tarihleri veya saatler doğrulanamadı':s.k==='C'?'İngilizce gösteri teyit edilemedi':'Haftalık program doğrulanamadı'),last:ok?date(now):old.status[id]?.last||null}
 console.log(s.feed||'',s.v,events.length,reason)
 db.events.push(...events.map(e=>({...e,source:id})))
 }
 }
 try{
 await Promise.all(Array.from({length:5},worker))
 const added={events:[],status:{}}
 const secondary=db.events.filter(e=>e.via)
 db.events=db.events.filter(e=>!e.via)
 await Promise.all([enrich(browser,db.events.filter(e=>!pages[e.v])),require('./extra.cjs').extra(browser,added,dates)])
 Object.assign(db.status,added.status)
 db.leads=added.leads
 for(const e of [...secondary,...added.events])require('./extra.cjs').merge(db.events,e)
 }finally{await browser.close()}
 const unique=new Map()
 db.events.sort((a,b)=>Number(a.source==='film')-Number(b.source==='film'))
 for(const e of db.events){
 if(/^(ma|di|wo|do|vr|za|zo)\s+\d{1,2}\s+[a-z]{3,}(?:\s+\d+)?$/i.test(e.n.trim()))continue
 if(e.u.includes('stand-up-het-jaar-uit-18467'))e.place='Wennekerpand'
 if(e.k==='F'||e.k==='M')e.genre=e.genre||'Tür belirtilmemiş'
 if(e.k==='F'&&!e.director)e.director='Doğrulanamadı'
 const key=[e.c,e.v,e.d,e.t,e.k==='F'?e.n.toLowerCase().replace(/\s*\(\d{4}\)$/,'').trim():e.n.toLowerCase()].join('|')
 if(!unique.has(key))unique.set(key,e)
 }
 db.events=[...unique.values()]
 console.log('Counts',db.events.length,'directors',db.events.filter(e=>e.director&&e.director!=='Doğrulanamadı').length,'exhibitions',db.events.filter(e=>e.k==='A').length,'comedy',db.events.filter(e=>e.k==='C').length)
 db.updated=new Date().toISOString()
 fs.writeFileSync(file,'window.program='+JSON.stringify(db,null,1))
 if(!Object.values(db.status).some(s=>s.ok))console.error('::warning::No fresh records')
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={normalize,screenings,dates,dayOf}
