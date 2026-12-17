import {withExamples} from './review.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const site=JSON.parse(readFileSync('content/site.json','utf8'))
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function pages(site,review=false){
const folder=review?'public/review':'public'
mkdirSync(folder,{recursive:true})
function render(file,blocks={}){
  const path='public/'+file+'.html'
  let html=readFileSync(path,'utf8')
  for(const [key,body] of Object.entries(blocks)){
    const start='<!-- '+key+' -->',end='<!-- /'+key+' -->'
    if(!html.includes(start)||!html.includes(end))throw Error('Missing '+key)
    html=html.split(start)[0]+start+'\n'+body+'\n'+end+html.split(end)[1]
  }
  if(review){
    html=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>')
      .replace(/<a class="nav-link" href="\/news-reports">News &amp; Reports<\/a>|<a class="nav-link" href="\/news-reports">News & Reports<\/a>/g,'')
      .replace(/<section class="news" id="news">[\s\S]*?<\/section>/,'')
      .replaceAll('href="/"','href="/review/homepage.html"')
      .replace(/href="\/(about-us|services|join-us|media|find-us|cookie-policy|privacy-policy|terms-and-conditions)(?=["#])/g,'href="/review/$1.html')
  }
  writeFileSync(folder+'/'+file+'.html',html)
}
if(review)for(const page of ['homepage','about-us','services','find-us','terms-and-conditions','privacy-policy','cookie-policy'])render(page)
const albums=(site.albums||[]).filter(a=>a.published&&a.photos?.length)
const featured=albums.filter(a=>a.featured).slice(0,2)
const others=albums.filter(a=>!featured.includes(a))
function gallery(a,compact=false){
  const layout=a.photos.length===5?'team-grid':a.photos.length===6?'christmas-grid':'auto-grid'
  const images=a.photos.map((src,i)=>{
    if(!/^\/media\//.test(src))throw Error('Invalid photo path')
    const caption=escape(a.name)+' · '+(i+1)+' / '+a.photos.length
    return `<figure class="g${i+1}" ${compact&&i?'hidden':''}><button type="button" aria-label="View ${caption}"><img loading="lazy" src="${escape(src)}" alt="${caption}"><span>${compact?escape(a.title):escape(a.name)}</span></button></figure>`
  }).join('\n')
  return `<div class="event-grid ${compact?'album-cover':layout}" data-album>${images}</div>`
}
const instagram='<a href="https://www.instagram.com/bwv_business/" target="_blank" rel="noopener">Follow BWV on Instagram ↗</a>'
const highlights=featured.map((a,i)=>`<section class="section ${i?'navy':'media-intro'}"><div class="container">
<div class="intro-grid"><div><div class="eyebrow rule-label">${escape(a.name)}</div><h2 class="serif h2">${escape(a.title)}</h2></div>
<p class="lead">${escape(a.description)} ${!i?instagram:''}</p></div>${gallery(a)}</div></section>`).join('\n')
const archive=others.length?`<section class="section"><div class="container" id="albums"><h2 class="serif h2">More moments at BWV</h2>
<div class="albums">${others.map(a=>`<article>${gallery(a,true)}<p>${escape(a.description)}</p></article>`).join('')}</div></div></section>`:''
render('media',{albums:highlights+archive+(!featured.length?'<p class="container">'+instagram+'</p>':'')})

function position(job){
  const meta=[['Location',job.location],['Contract',job.contract],['Schedule',job.schedule],['Salary range',job.salary]]
  const info=[['Main Responsibilities',job.responsibilities],['Profile We Are Looking For',job.profile],['What We Offer',job.offer]]
  const apply=job.url&&/^https:\/\//.test(job.url)?`<a class="btn" href="${escape(job.url)}">Apply through Factorial ↗</a>`:''
  return `<div class="job-shell"><aside class="job-meta"><div class="eyebrow rule-label">Open Position</div>
<h2 class="serif">${escape(job.title)}</h2><dl>${meta.filter(([,v])=>v).map(([k,v])=>'<dt>'+k+'</dt><dd>'+escape(v)+'</dd>').join('')}</dl></aside>
<div class="job-content">${info.filter(([,v])=>v?.length).map(([k,v])=>'<h2>'+k+'</h2><ul>'+v.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ul>').join('')}${apply}</div></div>`
}
const jobs=site.jobs||[]
const openings=jobs.length===0?'<h2 class="serif h2">There are no open positions at the moment.</h2>':
  jobs.length===1?position(jobs[0]):'<h2 class="serif h2">Open positions</h2>'+jobs.map(j=>`<details name="jobs"><summary>${escape(j.title)} <small>${escape([j.location,j.schedule].filter(Boolean).join(' · '))}</small></summary>${position(j)}</details>`).join('')
const videos=(site.videos||[]).map(v=>{
  if(!/^[a-zA-Z0-9_-]{11}$/.test(v.id))throw Error('Invalid video ID')
  return `<button class="video-frame" data-video="${v.id}" aria-label="Play ${escape(v.title)}"><img loading="lazy" alt="" src="${review&&v.cover?escape(v.cover):'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'}"><span>${escape(v.title)}</span></button>`
}).join('\n')
render('join-us',{jobs:'<section class="section paper"><div class="container openings" id="positions">'+openings+'</div></section>',videos:'<div class="video-grid">'+videos+'</div>'})
}
pages(site)
pages(withExamples(site),true)
writeFileSync('public/news-visibility.css',site.news?'/* News enabled */\n':'#news, a[href^="/news-reports"]{display:none!important}\n')
