// Short-lived observations from official venue pages. A scheduled run never renews these timestamps.
window.checkedListings=[
 ...[
 ['Dune: Part Three','36318/HO00007268/0/dune-part-three','Denis Villeneuve','Aksiyon · Bilimkurgu','21:15','18:55 21:15'],
 ['Avengers: Doomsday','23946/HO00007190/0/avengers-doomsday','Anthony Russo, Joe Russo','Aksiyon · Bilimkurgu','21:00','20:50'],
 ['The Hunger Games: Sunrise on the Reaping','34235/HO00006753/0/the-hunger-games-sunrise-on-the-reaping','Francis Lawrence','Macera · Aksiyon','20:55','20:55'],
 ['Ebenezer','37208/HO00007207/0/ebenezer','Ti West','Dram · Fantastik','21:30',''],
 ['A Talent for Murder','38883/HO00007714/0/a-talent-for-murder','Anton Corbijn','Dram · Gerilim','21:10','19:05'],
 ['Wild Horse Nine','37938/HO00007464/0/wild-horse-nine','Martin McDonagh','Dram · Suç','21:40','21:30','Birleşik Krallık'],
 ['Murder by Death (1976)','39979/HO00008085/0000000029/murder-by-death-1976','Robert Moore','Komedi','22:00',''],
 ['The Only Living Pickpocket in New York','38925/HO00007810/0/the-only-living-pickpocket-in-new-york','Noah Segan','Gerilim · Suç','','22:00'],
 ['The Debut','38869/HO00008027/0/the-debut','Jesse Eisenberg','Dram · Komedi','','18:30'],
 ['Everybody Digs Bill Evans','39707/HO00008014/0/everybody-digs-bill-evans','Grant Gee','Biyografi · Dram','','19:10','İrlanda'],
 ['Club Kid','38909/HO00007769/0/club-kid','Jordan Firstman','Dram · Komedi','','21:30']
 ].flatMap(([n,path,director,genre,a,b,origin='ABD'])=>[a,b].flatMap((times,i)=>times.split(' ').filter(Boolean).map(t=>({
 c:0,k:'F',v:'Cinerama',n,u:'https://cineramabios.nl/movies/detail/'+path,director,genre,origin,d:'2026-12-'+(28+i),t,lang:'İngilizce',checked:'2026-12-28T18:33:00Z'
 })))),
 ...[
 ['2026-12-28','19:30','Eindejaarsconcert','eindejaarsconcert-ly8r',true],
 ['2027-01-02','19:00','Nieuwjaarsconcert','uitverkocht-nieuwjaarsconcert-qfdx',true],
 ['2027-01-03','14:30','Nieuwjaarsconcert · Rotterdams Operakoor','nieuwjaarsconcert-rotterdams-operakoor-presenteert-een-middag-vol-opera-7rtp',false]
 ].map(([d,t,n,id,sold])=>({d,t,n,u:'https://www.dedoelen.nl/nl/agenda/'+id,sold,c:0,v:'De Doelen',k:'M',genre:'Klasik',checked:'2026-12-28T18:22:00Z'})),
 ...[['2026-12-28','19:30'],['2026-12-29','19:45'],['2026-12-30','19:45'],['2027-01-02','19:45'],['2027-01-03','14:15']].map(([d,t],i)=>({
 d,t,c:3,v:'Amare',k:'S',n:i?'EVITA':'De Sneeuwkoningin (6+)',genre:i?'Müzikal':'Dans',u:'https://www.amare.nl/nl/agenda/'+(i?'evita-ry34':'de-sneeuwkoningin-6-bqwv'),checked:'2026-12-28T18:22:00Z'
 }))
]
