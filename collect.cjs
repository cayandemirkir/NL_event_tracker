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
 events.push({c,d,t:m[1],v,n:a.name,u:a.href,k:'F',lang:'EN altyazı',b:a.text.match(/\((\d{4})\)/)?.[1]||''})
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
 if(/ScreeningEvent/.test(o['@type'])||s.k==='F'||s.v==='LantarenVenster'&&!/concert|jazz|music|muziek/i.test(txt+' '+o['@type']))k='F'
 const sub=/eng(?:els|lish)?[ -](?:ondertit|sub)/i.test(txt+JSON.stringify(o.subtitleLanguage||''))
 const spoken=/^(en|eng|english|engels)(-|$)/i.test(o.inLanguage||'')||/(?:taal|gesproken|language)\s*:?\s*(engels|english)|engels gesproken/i.test(txt)
 if(k==='F'&&!sub&&!spoken)return []
 const until=o.endDate?.slice?.(0,10)
 const offer=[o.offers].flat()[0]||{}
 const img=[o.image].flat()[0]
 const base={c:s.c,k,v:s.v,place:o.location?.name||s.v,n:String(o.name).trim().slice(0,150),u:new URL(o.url||s.u,s.u).href,
 img:typeof img==='string'?img:img?.url,lang:k==='F'?sub?'EN altyazı':'İngilizce':'',sold:/soldout|uitverkocht|sold out/i.test(txt+offer.availability),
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
 await visit(s.v==='LantarenVenster'?'https://www.lantarenvenster.nl/muziek/':s.u)
 if(s.v==='Expat Cinema'){
 await page.waitForSelector('a[aria-label^="Open screening"]',{state:'attached',timeout:12000})
 return screenings(await page.evaluate(()=>Array.from(document.querySelectorAll('h3,a[aria-label^="Open screening"]'),a=>a.tagName==='H3'?{heading:a.textContent}:{text:a.parentElement.textContent.trim(),name:a.ariaLabel.replace(/^Open screening for /,''),href:a.href})))
 }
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
 if(s.v==='Kunsthal'){
 const art=await page.evaluate(()=>Array.from(document.querySelectorAll('a[href*="/tentoonstellingen/"]'),a=>({text:a.innerText,n:a.querySelector('h2,h3,h4')?.innerText,u:a.href})))
 for(const a of art){
 const ds=(a.text||'').match(/\d{1,2} [a-z]+ 20\d\d/ig)?.map(x=>{let [d,m,y]=x.split(' ');let i=month.indexOf(m.toLowerCase().slice(0,3).replace(/maa|mrt/,'mar').replace('mei','may').replace('okt','oct'));return i<0?'':y+'-'+String(i+1).padStart(2,'0')+'-'+d.padStart(2,'0')})
 if(ds?.length!==2||!a.n||!ds[0]||!ds[1])continue
 for(const d of dates)if([0,6].includes(new Date(d).getUTCDay())&&d>=ds[0]&&d<=ds[1]&&!/01-01|12-25|04-27/.test(d))events.push({...a,c:0,k:'A',v:s.v,d,t:'10:00',end:'17:00',start:ds[0],until:ds[1],b:'Normal ziyaret saatleri. Özel günlerde kontrol et.'})
 }
 }
 return events
}
function supplement(db){
 const shows=[
 [0,'Kunsthal','Signac · Symphony of Colours','2026-10-24','2027-02-28','Renk ve noktacılık üzerine bir resim sergisi.'],
 [0,'Kunsthal','Getekend: Rotterdam!','2026-10-17','2027-02-07','Rotterdam çizimleri.'],
 [0,'Kunsthal','Jip van den Toorn · Nu je er toch bent','2026-11-07','2027-04-11','Jip van den Toorn’un illüstrasyonları.'],
 [0,'Kunsthal','A Chair and You','2026-09-25','2027-01-31','Sanat ve tasarımın kesişimindeki sandalyeler.','https://kunsthal.nl/nl/tentoonstellingen/a-chair-and-you/'],
 [1,'Stedelijk Museum Schiedam','Broodnodig','2026-10-10','2027-03-14','Yemek, mutfak ve sofra kültürü.','https://stedelijkmuseumschiedam.nl/tentoonstelling/van-het-land-naar-de-keuken-en-de-tafel/'],
 [1,'Stedelijk Museum Schiedam','Mijn eten, mijn thuis','2026-10-10','2027-03-14','Yemek ve aidiyet üzerine.'],
 [1,'Stedelijk Museum Schiedam','Armando radicaal','2026-11-14','2027-05-17','Armando’nun Nul enstalasyonları.','https://stedelijkmuseumschiedam.nl/tentoonstelling/de-nul-installaties-van-armando/'],
 [1,'Stedelijk Museum Schiedam','Susanne Khalil Yusef','2026-11-14','2027-05-23','Sanatçının kişisel sergisi.']
 ]
 for(const d of dates){
 if(![0,6].includes(new Date(d).getUTCDay())||/01-01|12-25|04-27/.test(d))continue
 for(const [c,v,n,start,until,b,link] of shows){
 if(d<start||d>until)continue
 const u=link||venues.find(a=>a.v===v).u
 db.events.push({c,v,n,d,start,until,b:b+' Normal müze saatleri, gitmeden doğrula.',u,k:'A',t:c?'11:00':'10:00',end:'17:00',manual:true})
 }
 for(const [c,v,t,b,end='17:00'] of [[0,'Fenix','10:00','Göç ve çağdaş sanat'],[2,'Royal Delft','09:00','Delft seramikleri','17:30'],[3,'Kunstmuseum','10:00','Modern sanat ve tasarım'],[4,'De Lakenhal','10:00','Leiden sanat tarihi'],[5,'Centraal Museum','11:00','Sanat ve tasarım'],[6,'Rijksmuseum','09:00','Hollanda resim sanatı']]){
 db.events.push({c,v,n:v+' · Müze ziyareti',d,t,end,k:'A',u:venues.find(a=>a.v===v).u,b:b+'. Normal hafta sonu saatleri, özel günleri kontrol et.',manual:true})
 }
 }
 if(dates.includes('2026-12-30'))db.events.push({c:5,v:'TivoliVredenburg',k:'M',n:'Slotconcert · Internationaal Kamermuziekfestival',d:'2026-12-30',t:'20:00',b:'Utrecht oda müziği festivalinin kapanış konseri. Normal biletler 38–48 €.',u:'https://www.tivolivredenburg.nl/agenda/31725322/slotconcert-30-12-2026',manual:true})
}

async function main(){
 const browser=await require('playwright').chromium.launch()
 const queue=[{v:'Expat Cinema',u:'https://www.expatcinema.com/',id:'film'},...venues.filter((s,i)=>s.k!=='F'||s.c===1).filter((s,i,a)=>a.findIndex(x=>x.u===s.u)===i)]
 const db={updated:now.toISOString(),events:[],status:{}}
 async function worker(){
 while(queue.length){
 const s=queue.shift(),id=s.id||s.u,page=await browser.newPage({timezoneId:zone,locale:'nl-NL'})
 await page.route('**/*',r=>['font','image','media'].includes(r.request().resourceType())?r.abort():r.continue())
 let events=[]
 try{events=await scan(page,s)}catch(e){console.warn(s.v,e.message.slice(0,100))}
 finally{await page.close()}
 const ok=events.length>0
 db.status[id]={ok,last:ok?date(now):old.status[id]?.last||null}
 console.log(s.v,events.length)
 db.events.push(...events.map(e=>({...e,source:id})))
 }
 }
 try{await Promise.all(Array.from({length:4},worker))}finally{await browser.close()}
 for(const e of old.events){
 const source=e.source||(e.k==='F'?'film':venues.find(s=>s.v===e.v&&s.c===e.c)?.u)
 if(!e.manual&&dates.includes(e.d)&&!db.status[source]?.ok)db.events.push({...e,source})
 }
 supplement(db)
 const unique=new Map()
 for(const e of db.events){
 if(/^(ma|di|wo|do|vr|za|zo)\s+\d{1,2}\s+[a-z]{3,}(?:\s+\d+)?$/i.test(e.n.trim()))continue
 if(e.u.includes('stand-up-het-jaar-uit-18467'))e.place='Wennekerpand'
 const prior=old.events.find(a=>a.u===e.u&&a.d===e.d&&a.t===e.t)
 if(prior?.b&&e.k==='F'&&prior.b.length>5)e.b=prior.b
 const key=[e.c,e.v,e.d,e.t,e.n.toLowerCase()].join('|')
 if(!unique.has(key)||e.manual)unique.set(key,e)
 }
 db.events=[...unique.values()]
 fs.writeFileSync(file,'window.program='+JSON.stringify(db,null,1))
 if(!Object.values(db.status).some(s=>s.ok))console.error('::warning::No fresh records')
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={supplement,normalize,screenings,dates,dayOf}
