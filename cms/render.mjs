import {parse} from 'node-html-parser'
import {createHash} from 'node:crypto'
import {esc,words,address,pages,collections,cleanCollection} from './model.mjs'
import seed from './seed.json' with {type:'json'}
export const initial=key=>Object.hasOwn(seed,key)?seed[key]:{}
const hash=v=>createHash('sha256').update(v).digest('hex').slice(0,14)
function fieldsFor(doc,values,edit){
  const fields=[],seen=new Map()
  function add(el,type,value,label,prop){
    const base=hash([type,el.tagName,value,prop].join('|'))
    const n=seen.get(base)||0
    seen.set(base,n+1)
    const id=base+'-'+n
    const saved=typeof values[id]==='string'?values[id]:value
    fields.push({id,type,value,label,prop})
    if(edit)el.setAttribute('data-bwv-'+type,id)
    return saved
  }
  // Keep the text on either side of an emphasized phrase independent.
  for(const el of doc.querySelectorAll('.manifesto blockquote')){
    el.set_content(el.childNodes.map(n=>n.nodeType===3&&n.text.trim()?'<span class="bwv-fragment">'+n.rawText+'</span>':n.toString()).join(''))
  }
  for(const el of doc.querySelectorAll('.bwv-fragment,h1,h2,h3,h4,h5,h6,p,blockquote,a,button.btn,.eyebrow,.mask-kicker,.culture-kicker,.culture-intro-note,.visual-caption,.metric span,.trust-title,.report-list span,.report-list li,main li,main label,.choice span,.footer-bottom>span,.accent,.contact-panel strong,h1 strong,.marker,.step,.copyblock strong')){
    if(el.closest('[data-collection],.video-grid,#positions,.playlist-link,.social,.check-box,.arrow,svg'))continue
    const group=el.childNodes.filter(node=>node.nodeType===3&&node.text.trim()||node.tagName==='BR')
    while(group[0]?.tagName==='BR')group.shift()
    if(group.at(-1)?.text.trim()==='.'&&group.at(-1).previousSibling?.tagName==='STRONG')group.pop()
    if(group.length){
      const value=group.map(x=>x.tagName==='BR'?'\n':x.text.trim()).join('').trim()
      if(value&&/[\p{L}\p{N}]/u.test(value)){
        const next=add(el,'text',value,/^H\d$/.test(el.tagName)?'Título':el.tagName==='A'||el.tagName==='BUTTON'?'Texto da ligação':'Texto')
        if(next!==value){
          const first=group[0],last=group.at(-1)
          const prefix=/^\s/.test(first.rawText)||first.previousSibling?' ':''
          const suffix=/\s$/.test(last.rawText)||last.nextSibling?' ':''
          for(const node of group.slice(1))node.remove()
          first.rawText=prefix+words(next)+suffix
        }
      }
    }
    if(el.tagName==='A'&&el.hasAttribute('href')){
      const url=add(el,'url',el.getAttribute('href'),'Destino')
      if(address(url))el.setAttribute('href',esc(url))
    }
  }
  for(const el of doc.querySelectorAll('.social a')){
    const url=add(el,'url',el.getAttribute('href'),el.getAttribute('aria-label')||'Rede social')
    if(address(url))el.setAttribute('href',esc(url))
  }
  for(const el of doc.querySelectorAll('.metric strong[data-count]')){
    const number=add(el,'number',el.getAttribute('data-count'),'Valor')
    if(/^\d{1,7}$/.test(number))el.setAttribute('data-count',number)
  }
  for(const el of doc.querySelectorAll('img,.hero-media,.hero#home')){
    if(el.closest('[data-collection],.video-grid,.brand'))continue
    const isImg=el.tagName==='IMG'
    const bg=el.getAttribute('style')||doc.querySelector('style')?.text.match(/\.hero\{[^}]+\}/)?.[0]||''
    const original=isImg?el.getAttribute('src'):bg.match(/url\(['"]?([^'")]+)/)?.[1]
    if(!original)continue
    const src=add(el,'image',original,'Imagem')
    if(isImg){
      const alt=add(el,'alt',el.getAttribute('alt')||'','Texto alternativo',original)
      el.setAttribute('alt',esc(alt))
    }
    if(src!==original&&address(src,true)){
      if(isImg)el.setAttribute('src',esc(src))
      else if(!/[();{}]/.test(src)){
        const style=el.getAttribute('style')||bg.slice(bg.indexOf('{')+1,-1)
        el.setAttribute('style',esc(style.replace(original,()=>src)))
      }
    }
  }
  for(const [selector,type] of [['title','title'],['meta[name=description]','description']]){
    const el=doc.querySelector(selector)
    if(!el)continue
    const val=add(el,type,type==='title'?el.text:el.getAttribute('content')||'',type==='title'?'Título SEO':'Descrição SEO')
    if(type==='title')el.set_content(esc(val));else el.setAttribute('content',esc(val))
  }
  return fields
}
const img=(url,alt='')=>url?'<img loading="lazy" src="'+esc(url)+'" alt="'+esc(alt)+'">':''
function gallery(a,compact=false){
 const layout=a.photos.length===5?'team-grid':a.photos.length===6?'christmas-grid':'auto-grid'
 return `<div class="event-grid ${compact?'album-cover':layout}" data-album>${a.photos.map((src,i)=>{
   const caption=esc(a.name||a.title)+' · '+(i+1)+' / '+a.photos.length
   return `<figure class="g${i+1}" ${compact&&i?'hidden':''}><button type="button" aria-label="View ${caption}"><img loading="lazy" src="${esc(src)}" alt="${caption}"><span>${words(compact?a.title:a.name||a.title)}</span></button></figure>`
 }).join('')}</div>`
}
function albums(items){
 const featured=items.filter(a=>a.featured).slice(0,2)
 const rest=items.filter(a=>!featured.includes(a))
 const instagram='<a href="https://www.instagram.com/bwv_business/" target="_blank" rel="noopener">Follow BWV on Instagram ↗</a>'
 return featured.map((a,i)=>`<section class="section ${i?'navy':'media-intro'}"><div class="container"><div class="intro-grid"><div><div class="eyebrow rule-label">${words(a.name)}</div><h2 class="serif h2">${words(a.title)}</h2></div><p class="lead">${words(a.text)} ${!i?instagram:''}</p></div>${gallery(a)}</div></section>`).join('')+
 (rest.length?`<section class="section"><div class="container" id="albums"><h2 class="serif h2">More moments at BWV</h2><div class="albums">${rest.map(a=>'<article>'+gallery(a,true)+'<p>'+words(a.text)+'</p></article>').join('')}</div></div></section>`:'')+(!featured.length?'<p class="container">'+instagram+'</p>':'')
}
function posts(items){
 return '<div class="container section bwv-archive">'+items.map(a=>`<a href="/news-reports/${a.slug}">${img(a.image)}<div class="news-meta">${words(a.category)} · ${esc(a.date)}</div><h3 class="serif">${words(a.title)}</h3><p>${words(a.summary)}</p></a>`).join('')+'</div>'
}
export function render(html,key,state={},edit=false,slug=''){
 if(!Object.hasOwn(pages,key))throw Error('Página desconhecida')
 const doc=parse(html,{comment:true})
 const items=k=>{
   try{return cleanCollection(k,state[k]??initial(k)).filter(a=>a.published)}
   catch{return []}
 }
 const set=(selector,k,markup)=>{
   const el=doc.querySelector(selector)
   if(!el)return
   el.setAttribute('data-collection',k)
   el.set_content(markup)
 }
 const news=state.news===true
 if(!news)doc.querySelectorAll('a[href="/news-reports"],#news').forEach(el=>el.remove())
 if(key==='homepage'){
   const clients=items('clients'),cards=items('highlights'),reviews=items('testimonials')
   const logos=clients.map(a=>'<div class="client-logo">'+img(a.image,a.title)+'</div>').join('')
   const strip=clients.length?logos.repeat(Math.ceil(6/clients.length)):''
   set('#logoTrack','clients',strip+strip)
   if(!strip){doc.querySelector('.logo-window')?.remove();doc.querySelector('#clients')?.remove()}
   set('.hero-track','highlights',cards.map(a=>`<article class="hero-card"><div class="hero-card-media">${img(a.image)}</div><div class="hero-card-copy"><h3>${a.url?'<a href="'+esc(a.url)+'">'+words(a.title)+'</a>':words(a.title)}</h3><p>${words(a.text)}</p></div></article>`).join(''))
   if(!cards.length)doc.querySelector('.hero-carousel').setAttribute('style','display:none')
   set('.test-cards','testimonials',reviews.map(a=>`<article class="test-card"><div class="quote-mark">“</div><blockquote>${words(a.text)}</blockquote><div class="person">${img(a.image)}<div><strong>${words(a.title)}</strong><small>${words(a.role)}</small></div></div></article>`).join(''))
   if(!reviews.length)doc.querySelector('.testimonials')?.remove()
 }
 if(key==='media')set('main','albums',albums(items('albums')))
 if(news||key==='news-reports'){
   const reports=items('posts').sort((a,b)=>b.date.localeCompare(a.date))
   if(key==='homepage'){
     if(!reports.length)doc.querySelector('#news')?.remove()
     else set('.news-grid','posts',posts(reports.slice(0,3)))
   }
   if(key==='news-reports')set('main','posts',posts(reports))
 }
 const fields=fieldsFor(doc,state[key]||{},edit)
 if(slug){
   const a=items('posts').find(a=>a.slug===slug)
   if(!a||!news)return null
   doc.querySelector('title').set_content(esc(a.seo||a.title+' | BWV'))
   doc.querySelector('meta[name=description]')?.setAttribute('content',esc(a.description||a.summary))
   doc.querySelector('.hero-copy').set_content(`<a href="/news-reports">← News &amp; Reports</a><h1 class="serif">${words(a.title)}</h1><p>${[a.date,a.author,a.category].filter(Boolean).map(esc).join(' · ')}</p>`)
   set('main','posts',`<article class="container article-body section bwv-post">${img(a.image)}<p class="lead">${words(a.summary)}</p>${a.body.split(/\n\s*\n/).map(x=>x.startsWith('## ')?'<h2>'+words(x.slice(3))+'</h2>':'<p>'+words(x)+'</p>').join('')}</article>`)
 }
 return {html:doc.toString(),fields}
}
