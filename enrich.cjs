const compact=x=>String(x||'').replace(/\s+/g,' ').trim()
function tags(text,dict,max=3){
 return Object.entries(dict).filter(([,re])=>re.test(text)).slice(0,max).map(([label])=>label).join(' · ')
}
const music={
 'Klasik':/klassiek|classical|chamber music|kamermuziek|symphon|symfon|filharmon|bach\b|beethoven|schubert|mozart|liszt|strijkkwartet/i,
 'Caz':/jazz/i,'Rock':/\brock\b/i,'Indie':/\bindie\b/i,'Pop':/\bpop\b|popmuziek|synthpop|k-pop|ABBA\b/i,
 'Elektronik':/techno|electronic|elektronisch|house music|drum (?:and|&) bass/i,'Hip-hop':/hip.?hop|\brap\b/i,
 'Metal':/metal\b/i,'Folk':/\bfolk\b/i,'Soul':/\bsoul\b/i,'Blues':/\bblues\b/i,'Funk':/\bfunk\b/i,'R&B':/r&b/i,'Reggae':/reggae/i,'Punk':/punk/i,'Koro':/koor|choir/i
}
const genres={'Dram':/drama/i,'Komedi':/comedy|komedie/i,'Aksiyon':/action/i,'Macera':/adventure/i,'Belgesel':/document/i,'Gerilim':/thriller/i,'Animasyon':/animat/i,'Bilimkurgu':/science fiction|sci.fi/i,'Korku':/horror/i,'Romantik':/romance/i,'Suç':/crime/i,'Fantastik':/fantasy/i,'Gizem':/mystery/i,'Savaş':/\bwar\b/i,'Tarih':/history/i,'Aile':/family/i,'Müzik':/music/i,'Western':/western/i}
const themes={'Grafiti':/graffiti/i,'Çevre ve plastik kirliliği':/plastic sea|plastic soup|plasticvervuiling/i,'Çiçekler':/bloemen|flowers/i,'Ses sanatı':/sound art|geluidskunst|klankkunst|geluid|muziek/i,'Noktacılık':/pointill/i,'Resim':/schilder|paintings?|canvas/i,'Göç':/migrat|migreert|vluchteling/i,'Fotoğraf':/fotogra|photogra/i,'Tasarım':/design|ontwerp|stoel/i,'Moda':/fashion|mode\b|kleding/i,'Mimari':/architect/i,'Doğa':/\bnature\b|\bnatuur\b|bloemen|flowers/i,'Portre':/portret|portrait/i,'Kimlik':/identit/i,'Dil':/\btaal\b|language/i,'Yemek kültürü':/\bfood\b|voedsel|\bkeuken\b|\beten\b/i,'Heykel':/sculpt|beeldhouw/i,'İllüstrasyon':/tekening|getekend|illustrat/i,'Enstalasyon':/installa/i,'Tekstil':/textiel|textile/i,'Soyut sanat':/abstract/i,'Seramik':/keramiek|ceramic/i,'Toplumsal tarih':/maatschapp|social history/i,'Dijital sanat':/digital/i,'Denizcilik':/maritime|zeevaart/i,'Arkeoloji':/archeolo|archaeolo/i}
function turkey(s){
 const m=String(s).match(/(?<!\p{L})(?:Türkiye|Turkiye|Turkish|Turkije|Turks(?:e|talig)?|Türk(?:çe|iye|ish)?|Istanbul|İstanbul|Ankara|Izmir|İzmir|Anatolia(?:n)?|Anadolu|Bosphorus|Ottoman|Osmanlı|Nuri Bilge Ceylan|Zeki Demirkubuz|Fatih Ak[iı]n|Deniz Gamze Ergüven|Yılmaz Güney)(?!\p{L})/iu)
 return m?.[0]||(/\bTurkey\b(?!\s+(dinner|sandwich|breast|roast))/u.test(s)?'Turkey':'')
}
function english(s){
 return /\b(eng|english|engels|engelstalig|en)\b/i.test(s.replace(/\ben\b/g,''))&&!/\b(nld|nl|dutch|nederlands|nederlandstalig|mixed.language|bilingual|not in english|non.english)\b/i.test(s)
}
function comedy(txt,s){
 if(!/stand[ -]?up|comedy club|comedy night|english comedy|standupcomedy/i.test(txt+' '+(s.k==='C'?s.v:''))&&s.k!=='C')return false
 return english(txt.replace(/\ben\b/gi,m=>m==='EN'?'ENG':''))&&!/improv(?:isation)?\b|workshop/i.test(txt)
}
function field(raw,names){
 const pattern=new RegExp('(?:^|\\n)\\s*(?:'+names+')\\s*:?\\s*([^\\n]{1,140})','i')
 let v=compact(raw.match(pattern)?.[1]).split(/(?:Genre|Language|Subtitles|Runtime|Rating|Director|Country|Production|Jaar|Taal|Land)\s*:/i)[0].trim()
 return /^(genre|language|subtitles|runtime|rating|land|jaar|taal)\b/i.test(v)?'':v
}
function filmMeta(raw,local=''){
 const director=field(raw,'Directors?|Regie')||field(local,'Regie|Director')
 const g=field(raw,'Genres?')||field(local,'Genre')
 const language=field(raw,'Languages?')||field(local,'Taal')
 const country=field(local,'Productieland(?:en)?|Land van herkomst|Land|Country of origin|Country|Countries|Production countries')||field(raw,'Country')
 const region=tags(country,{'Avrupa':/sweden|zweden|switzerland|zwitserland|france|frankrijk|belgi|germany|duitsland|netherlands|nederland|poland|polen|spain|spanje|italy|italië|italie|romania|roemeni|norway|noorwegen|denmark|denemarken|united kingdom|verenigd koninkrijk|greece|griekenland|finland|portugal|czech|tsjech|austria|oostenrijk/i,'ABD':/\busa?\b|united states|verenigde staten/i,'Türkiye':/turk|türk/i,'Asya':/japan|china|korea|india|thailand|taiwan|iran/i})
 const locales={FR:'FR',AT:'AT',DE:'DE',SE:'SE',HU:'HU',CH:'CH',NL:'NL',GB:'GB',VS:'US',US:'US',TR:'TR',JP:'JP',Nederland:'NL',Zweden:'SE',Frankrijk:'FR',Duitsland:'DE',Roemenië:'RO',Noorwegen:'NO',België:'BE',Canada:'CA',Oostenrijk:'AT',Zwitserland:'CH',Italië:'IT',Brazilië:'BR',Kroatië:'HR',Japan:'JP','Hong Kong':'HK','Verenigd Koninkrijk':'GB',Turkije:'TR'}
 const countries=country.split(/,\s*/).map(x=>locales[x]||x)
 const label=new Intl.DisplayNames('tr',{type:'region'})
 const names=countries.map(x=>/^[A-Z]{2}$/.test(x)?label.of(x):x).join(', ')
 const area=region||tags(countries.join(' '),{'Avrupa':/\b(FR|AT|DE|SE|HU|CH|NL|GB|RO|NO|BE|IT|HR)\b/,'Asya':/\b(JP|HK)\b/,'Güney Amerika':/\bBR\b/,'Kuzey Amerika':/\b(CA|US)\b/})
 const origin=[area,names&&names.length<=68?names:'',/independent film\b|onafhankelijke film\b/i.test(local)?'Bağımsız':'' ].filter(Boolean).join(' · ')
 const langs={Japanese:'Japonca',English:'İngilizce',Swedish:'İsveççe',Chinese:'Çince',Romanian:'Rumence',French:'Fransızca',German:'Almanca',Dutch:'Felemenkçe',Cantonese:'Kantonca',Spanish:'İspanyolca',Czech:'Çekçe',Portuguese:'Portekizce',Croatian:'Hırvatça',Hungarian:'Macarca',Italian:'İtalyanca',Turkish:'Türkçe',Russian:'Rusça',Korean:'Korece',Arabic:'Arapça'}
 return {director,genre:tags(g,genres,4)||g,language:langs[language]||language,origin}
}
async function detail(page,u){
 const target=new URL(u)
 if(target.protocol!=='https:'||!/(\.nl|\.com|\.org|\.eu|\.film|\.be)$/i.test(target.hostname))return ''
 const r=await page.goto(u,{waitUntil:'domcontentloaded',timeout:8500})
 if(!r?.ok())return ''
 await page.waitForTimeout(450)
 return page.evaluate(()=> (document.querySelector('main')||document.body).innerText.slice(0,8000))
}
async function enrich(browser,events){
 const groups=new Map()
 for(const e of events){
 if(!['F','M','S'].includes(e.k))continue
 const id=e.info||e.u
 if(!groups.has(id))groups.set(id,[])
 groups.get(id).push(e)
 }
 const tasks=[...groups.values()]
 async function worker(){
 const p=await browser.newPage({timezoneId:'Europe/Amsterdam'})
 await p.route('**/*',r=>['font','image','media'].includes(r.request().resourceType())?r.abort():r.continue())
 while(tasks.length){
 const batch=tasks.shift(),e=batch[0]
 const read=u=>detail(p,u).catch(()=>'')
 if(e.k==='F'){
 const raw=e.info?await read(e.info):''
 let local=await read(e.u)
 if(!local&&batch.some(x=>x.u!==e.u))local=await read(batch.find(x=>x.u!==e.u).u)
 const meta=filmMeta(raw,local)
 const tr=turkey([e.n,meta.director,meta.origin,meta.language,raw.split(/Today|Tomorrow/)[0].slice(0,1300),local.slice(0,1200)].join(' '))
 for(const x of batch)Object.assign(x,meta,{tr:tr||x.tr})
 }else{
 const raw=(await read(e.u)).split(/Ook interessant|Meer concerten|Related events|Bekijk ook|You may also like/i)[0].slice(0,2200)
 for(const x of batch){
 if(x.k==='M')x.genre=x.genre||tags(x.n+' '+raw,music)
 x.tr=x.tr||turkey(x.n+' '+raw)
 }
 }
 }
 await p.close()
 }
 await Promise.all([worker(),worker(),worker()])
}
const months='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
function range(txt){
 const found=[...compact(txt).toLowerCase().matchAll(/\b(\d{1,2})[ .\/-]+(jan|feb|maa|mrt|mar|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec|\d{1,2})[a-z]*[. \/-]+(20\d\d)\b/g)]
 for(let i=1;i<found.length;i++){
 const a=found[i-1],b=found[i]
 if(b.index-a.index-a[0].length>28)continue
 const [start,until]=[a,b].map(([,d,m,y])=>{
 const mon=+m||months.indexOf(({mrt:'mar',maa:'mar',mei:'may',okt:'oct'})[m]||m)+1
 const val=y+'-'+String(mon).padStart(2,'0')+'-'+d.padStart(2,'0')
 return Number.isFinite(Date.parse(val))&&new Date(val).toISOString().startsWith(val)?val:''
 })
 if(start&&until&&start<until)return {start,until}
 }
}
const artSites={
 'Foam':['https://www.foam.org/en/programme','10:00','18:00'],
 'Huis Marseille':['https://huismarseille.nl/tentoonstellingen/','10:00','18:00'],
 'Depot Boijmans':['https://www.boijmans.nl/nl/zien-en-doen/tentoonstellingen','11:00','17:00'],
 'KM21':['https://www.km21.nl/nl/tentoonstellingen','11:00','17:00'],
 'Fotomuseum':['https://www.fotomuseumdenhaag.nl/nl/tentoonstellingen','11:00','17:00'],
 'Beelden aan Zee':['https://www.beeldenaanzee.nl/tentoonstellingen','10:00','17:00'],
 'Kunsthal':['https://kunsthal.nl/nl/tentoonstellingen/','10:00','17:00'],
 'Stedelijk Museum Schiedam':['https://stedelijkmuseumschiedam.nl/tentoonstellingen/','11:00','17:00'],
 'De Lakenhal':['https://www.lakenhal.nl/nl/overzicht/tentoonstellingen','10:00','17:00'],
 'Centraal Museum':['https://www.centraalmuseum.nl/programma','11:00','17:00'],
 'Kunstmuseum':['https://www.kunstmuseum.nl/nl/tentoonstellingen','10:00','17:00'],
 'Fenix':['https://www.fenix.nl/nl/tentoonstellingen/','10:00','17:00'],
 'Royal Delft':['https://museum.royaldelft.com/','09:00','17:30'],
 'Rijksmuseum':['https://www.rijksmuseum.nl/nl/zien-en-doen','09:00','17:00']
}
async function exhibitions(page,s,dates){
 const config=artSites[s.v]
 if(!config)return []
 const cards=await page.evaluate(()=>Array.from(document.querySelectorAll('main a[href],article a[href],a[href*="tentoonstelling"],a[href*="/verhaal/"]'),a=>{
 if(a.hostname!==location.hostname)return
 let node=a
 for(let j=0;j<5&&node;j++,node=node.parentElement){
 const text=node.innerText||''
 if(text.length>550||node.querySelectorAll('h2,h3,h4').length>1)break
 if((text.match(/20\d\d/g)||[]).length===2)return {u:a.href,text,n:node.querySelector('h2,h3,h4,h5')?.innerText||a.querySelector('img')?.alt}
 }
 }).filter(Boolean))
 const events=[],seen=new Set()
 for(const card of cards){
 const span=range(card.text)
 if(!span||span.until<dates[0]||span.start>dates[6]||seen.has(card.u)||seen.size>=12)continue
 if(!/exhib|tentoon|programma|programme|verhaal|collectie|te-zien|zien-en-doen/i.test(card.u)||/vakantie|families-kinderen|workshop|rondleiding|guided-tour|lecture|cursus|activiteiten/i.test(card.u))continue
 if(s.v==='Rijksmuseum'&&!card.u.includes('/tentoonstellingen/'))continue
 seen.add(card.u)
 const raw=await detail(page,card.u).catch(()=>'')
 if(!raw)continue
 const title=compact(await page.locator('h1').first().textContent({timeout:800}).catch(()=>''))||compact(card.n)
 if(!title||title.length>155||/^(tentoonstellingen|programma|agenda|home|overzicht|nu te zien)$/i.test(title))continue
 const body=raw.slice(0,2000)
 const theme=tags(title+' '+body.slice(0,1050),themes,3)
 const intro=body.split('\n').map(compact).find(l=>l.length>65&&!/cookies|menu|tickets|bezoek|openingstijden/i.test(l))
 for(const d of dates){
 const wd=new Date(d).getUTCDay()
 const late=s.v==='Foam'&&[4,5].includes(wd)
 if(d<span.start||d>span.until||(![0,6].includes(wd)&&config[2]<='17:30'&&!late)||/01-01|12-25|04-27|12-31|12-24/.test(d))continue
 events.push({...span,n:title,c:s.c,v:s.v,k:'A',d,u:card.u,t:[0,6].includes(wd)?config[1]:'17:30',end:late?'21:00':config[2],tr:turkey(body),b:theme?'Tema · '+theme:intro?'Kaynak · '+intro.split(' ').slice(0,12).join(' ')+'…':'Tema belirtilmemiş',lang:'Normal ziyaret saatleri'})
 }
 }
 return events
}
module.exports={tags,music,turkey,comedy,filmMeta,enrich,range,artSites,exhibitions}
