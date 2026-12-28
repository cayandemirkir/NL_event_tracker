const {tags,turkey,range,music}=require('./enrich.cjs')
const pages={
 'Cinerama':'https://cineramabios.nl/?main_section=today',
 'Dokhuis':'https://dokhuis.org/programma/',
 'Comedy Club Haug':'https://comedyclubhaug.com/shows#english',
 'Nederlands Fotomuseum':'https://nederlandsfotomuseum.nl/nu-te-zien/',
 'Nieuwe Instituut':'https://nieuweinstituut.nl/pages/now-on-display',
 'Amare':'https://www.amare.nl/nl/agenda',
 'De Doelen':'https://www.dedoelen.nl/nl/agenda'
}
const months='jan feb mrt apr mei jun jul aug sep okt nov dec'.split(' ')
const workshop=/workshop|masterclass|wijkatelier|maakatelier|lino printing|knutselatelier|fotocursus|tekenles/i
const cancelled=/geannuleerd|afgelast|cancelled|verplaatst|postponed/i
const clock=/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/
const plus=(day,i)=>new Date(Date.parse(day)+86400000*i).toISOString().slice(0,10)
function when(text,dates){
 const m=text.toLowerCase().match(/\b(\d{1,2})\s+(jan|feb|maa|mrt|mar|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?(?:\s+['’]?(20\d\d|\d\d)(?![:.\d]))?/)
 if(!m)return
 const month=months.indexOf(({maa:'mrt',mar:'mrt',may:'mei',oct:'okt'})[m[2]]||m[2])+1
 return dates.find(d=>+d.slice(8)===+m[1]&&+d.slice(5,7)===month&&(!m[3]||d.slice(0,4).endsWith(m[3])))
}
function item(s,n,u,text,days,k=s.k){
 const d=when(text,days),m=text.match(clock)
 if(!d||!m||!n||!/^https?:/.test(u)||cancelled.test(n+' '+text))return
 if(workshop.test(n))k='W'
 else if(k!=='C'&&/stand.up|comedy night/i.test(n))return
 const t=m[1].padStart(2,'0')+':'+m[2]
 return {n,u,c:s.c,v:s.v,d,t,k,tr:turkey(n),genre:k==='M'?tags(text+' '+n,music):'',sold:/uitverkocht|sold out/i.test(text),lang:k==='C'?'İngilizce':''}
}
async function go(p,u){
 const r=await p.goto(u,{waitUntil:'domcontentloaded',timeout:16000})
 if(!r?.ok())throw Error(String(r?.status()))
}
const lines=s=>s.split('\n').map(l=>l.trim()).filter(Boolean)
function haug(card,days){
 const l=lines(card.text)
 if(l[2]!=='ENG'||!card.n||/improv\b/i.test(card.n))return
 return item({c:0,v:'Comedy Club Haug',k:'C'},card.n,card.u,card.text,days)
}
async function cinema(p,days){
 const out=[],films=new Map()
 await p.waitForSelector('.movie-container-full .megatix-click-handler',{timeout:12000})
 for(const d of days){
 try{
 if(d!==days[0])await go(p,pages.Cinerama)
 await p.waitForSelector('#dates_filter option[value="'+d+'"]',{state:'attached',timeout:3000})
 const today=await p.evaluate(()=>document.querySelector('#dates_filter option:nth-child(2)')?.value)
 if(today!==days[0])continue
 if(d!==days[0]){
 const idx=await p.evaluate(d=>[...document.querySelector('#dates_filter').options].findIndex(x=>x.value===d),d)
 await p.locator('#dates_filter').locator('..').locator('p.CaptionCont').click({timeout:3000})
 await p.locator('#dates_filter').locator('..').locator('li.opt').nth(idx).click({timeout:3000})
 await p.waitForLoadState('networkidle',{timeout:4800}).catch(()=>{})
 await p.waitForTimeout(800)
 if(await p.locator('#dates_filter').inputValue({timeout:2000})!==d)continue
 }
 const cards=await p.evaluate(()=>[...document.querySelectorAll('.movie-container-full')].filter(e=>e.offsetWidth).map(e=>{
 const a=[...e.querySelectorAll('a[href*="/movies/detail/"]')].find(x=>x.innerText.trim())
 return {n:a?.innerText.trim(),u:a?.href,slots:[...e.querySelectorAll('a.megatix-click-handler')].filter(x=>x.offsetWidth).map(x=>x.innerText.trim())}
 }))
 console.log('Cinerama date',d,cards.length)
 for(const {n,u,slots} of cards){
 if(!n||!u||new URL(u).hostname!==new URL(pages.Cinerama).hostname)continue
 if(!films.has(u))films.set(u,[])
 for(const t of slots)if(/^\d\d:\d\d$/.test(t))films.get(u).push({n,u,t,d,v:'Cinerama',c:0,k:'F'})
 }
 }catch(err){console.warn('Cinerama',d,err.message.slice(0,90))}
 }
 for(const [u,shows] of films)try{
 await go(p,u)
 const body=await p.innerText('body')
 const versions=body.split(/AVAILABLE VERSIONS:|BESCHIKBARE VERSIES:/i)[1]?.split(/WE ALSO|OOK IN|DEZE FILM/i)[0]||body.split(/PROGRAMMATION|PROGRAMMA/i)[1]?.split(/Genre/i)[0]||''
 const en=/Engelse versie|English version/i.test(versions),sub=/Engelse ondertiteling|English subtitles/i.test(versions)
 if(!en&&!sub||lines(versions).filter(s=>/versie|version/i.test(s)&&!/Any version|Engelse versie|English version|Engelse ondertiteling|English subtitles/i.test(s)).length)continue
 const director=body.match(/(?:DIRECTORS?|REGIE|REGISSEURS?):\s*([^\n]+)/i)?.[1]?.trim()
 const genre=body.match(/Genre\s*\n([^\n]+)/i)?.[1]?.trim()
 const country=body.match(/(?:Country|Land)\s*\n([^\n]+)/i)?.[1]?.trim()
 for(const e of shows)out.push({...e,director,genre,origin:country,year:e.n.match(/\((\d{4})\)/)?.[1],tr:turkey([e.n,director,country].join(' ')),lang:sub?'EN altyazı':'İngilizce'})
 }catch{}
 return out
}
async function museum(p,s,days){
 const photo=s.v==='Nederlands Fotomuseum'
 const cards=await p.evaluate(photo=>[...document.querySelectorAll(photo?'.t-entry-title a':'main a[href*="/projects/"]')].map(a=>({
 n:(photo?a:a.querySelector('h2'))?.innerText.trim(),u:a.href,text:(photo?a.closest('.tmb'):a)?.innerText||''
 })).filter(a=>a.n),photo)
 const out=[]
 for(const {n,u,text} of cards){
 let span=range(text)
 if(!photo&&/tot en met/i.test(text)&&new URL(u).hostname===new URL(s.u).hostname){
 try{await go(p,u);span=range((await p.innerText('body')).slice(0,2800))}catch{continue}
 }
 if(!span)continue
 const theme=tags(text,{Fotoğraf:/foto|photo/i,'Emek ve sınıf':/arbeid|klasse\b/i,Kimlik:/identiteit/i,'Rol yapma oyunları':/rollenspel/i,Mimari:/architect/i,Tasarım:/ontwerp|design/i,'Spor':/sport/i,'Arşiv':/archief/i,'Dijital kültür':/digita/i})
 for(const d of days){
 const wd=new Date(d).getUTCDay(),late=!photo&&wd===4
 if(d<span.start||d>span.until||(!late&&wd!==0&&wd!==6)||/-(01-01|12-25|12-31|12-24|04-27)$/.test(d))continue
 out.push({...span,n,u,d,v:s.v,c:s.c,k:'A',t:late?'17:30':photo?'11:00':'10:00',end:late?'21:00':'17:00',tr:turkey(text),lang:'Normal ziyaret saatleri',b:theme?'Tema · '+theme:lines(text).find(l=>l.length>65&&l!==n)?.slice(0,145)||''})
 }
 }
 return out
}
async function direct(p,s,days){
 const future=Array.from({length:28},(_,i)=>plus(days[0],i))
 if(s.v==='Cinerama')return cinema(p,days)
 if(s.k==='A')return museum(p,s,days)
 if(s.k==='C'){
 await p.waitForSelector('.event-title__title',{timeout:13000})
 const cards=await p.evaluate(()=>[...document.querySelectorAll('a[href*="/shows/"]')].map(a=>({n:a.querySelector('.event-title__title')?.innerText.trim(),u:a.href,text:a.innerText})))
 return cards.map(x=>haug(x,future)).filter(Boolean)
 }
 if(s.v==='Dokhuis'){
 const cards=await p.evaluate(()=>[...document.querySelectorAll('article.event-item')].map(a=>({n:a.querySelector('h2')?.innerText.trim(),u:a.querySelector('a')?.href,text:a.innerText})))
 return cards.map(({n,u,text})=>item(s,n,u,text,future,workshop.test(text)?'W':/filmclub|filmavond/i.test(n)?'F':/concert|muziekavond/i.test(n)?'M':'O')).filter(e=>e&&e.k!=='F')
 }
 const out=[]
 const cards=await p.evaluate(()=>[...document.querySelectorAll('li.eventCard')].map(e=>({n:e.querySelector('h3.title')?.innerText.trim(),u:e.querySelector('a.desc')?.href,text:e.innerText})))
 for(const {n,u,text} of cards){
 if(!n||!u||!when(text,days)||cancelled.test(text))continue
 const k=/\bdans\b|musical|ballet|toneel/i.test(text)?'S':'M'
 if(/data & tijden/i.test(text)||!clock.test(text)){
 try{
 if(new URL(u).hostname!==new URL(s.u).hostname)continue
 await go(p,u)
 const slots=await p.locator('li.subshow').allInnerTexts()
 if(slots.length){out.push(...slots.map(l=>item(s,n,u,l,days,k)).filter(Boolean));continue}
 }catch{}
 }
 if(!/\d+ [a-z]+ - [a-z]+ \d+/i.test(text))out.push(item(s,n,u,text,days,k))
 }
 return out.filter(Boolean)
}
async function regional(p,s,days){
 const out=[]
 if(s.c===3){
 const links=await p.evaluate(()=>[...new Set([...document.links].filter(a=>a.hostname===location.hostname&&a.pathname.startsWith('/nl/agenda/')).map(a=>a.href))].slice(0,10))
 for(const u of links)try{
 await go(p,u)
 const {n,slots}=await p.evaluate(()=>({n:document.querySelector('h1')?.innerText.trim(),slots:[...document.querySelectorAll('.playlist .playlist-item__date')].map(e=>e.parentElement.innerText)}))
 for(const text of slots)if(/\bAmare\b/i.test(text))out.push(item(s,n,u,text,days,/concert|orkest/i.test(n)?'M':'S'))
 }catch{}
 }else{
 const cards=await p.evaluate(()=>[...document.querySelectorAll('.tile')].map(e=>({n:e.querySelector('h3')?.innerText.trim(),u:e.querySelector('a[href*="/agenda/"]')?.href,text:e.innerText,v:e.querySelector('a[href*="/locaties/"]')?.innerText.trim()})).filter(x=>x.n&&x.u))
 const seen=new Set()
 for(const {n,u,text,v} of cards){
 if(seen.has(u)||new URL(u).hostname!==new URL(s.u).hostname||!when(text,days))continue
 seen.add(u)
 const venue=s.k==='W'?v||lines(text)[2]:s.v
 if(!venue)continue
 if(s.k==='W')try{
 await go(p,u)
 const rows=await p.evaluate(()=>[...document.querySelectorAll('tr')].map(r=>[...r.querySelectorAll('td')].map(x=>x.innerText.trim())).filter(r=>r.length>=3))
 if(rows.length){
 for(const [date,t,place] of rows)out.push(item({...s,v:place||venue},n,u,date+' '+t,days))
 continue
 }
 }catch{}
 out.push(item({...s,v:venue},n,u,lines(text).slice(1,2).join(' '),days))
 }
 }
 return out.filter(Boolean).map(e=>({...e,via:s.feed}))
}
const cityFeeds=[
 {c:0,k:'W',v:'Uitagenda · Workshops',u:'https://www.uitagendarotterdam.nl/ontdek/workshops-in-rotterdam/'},
 {c:0,k:'M',v:'De Doelen',via:'Uitagenda',u:'https://www.uitagendarotterdam.nl/locaties/locatie/de-doelen/'},
 {c:3,k:'S',v:'Amare',via:'DenHaag.com',u:'https://denhaag.com/nl/amare'}
].map(x=>({...x,feed:x.via||x.v}))
module.exports={direct,pages,regional,cityFeeds,item,haug,when,workshop}
