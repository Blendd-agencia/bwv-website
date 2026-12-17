(()=>{
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function button(label,icon,action){
  const el=document.createElement('button')
  el.type='button'
  el.setAttribute('aria-label',label)
  el.textContent=icon
  el.onclick=action
  return el
}
const header=document.querySelector('header')
if(header){
  const nav=header.querySelector('nav')
  nav.id='main-nav'
  const toggle=button('Menu','☰',()=>setMenu(!header.classList.contains('menu-open')))
  toggle.className='menu-toggle'
  toggle.setAttribute('aria-controls',nav.id)
  header.append(toggle)
  function setMenu(open){
    header.classList.toggle('menu-open',open)
    toggle.setAttribute('aria-expanded',String(open))
    toggle.textContent=open?'×':'☰'
    if(open)nav.querySelector('a').focus()
  }
  setMenu(false)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&header.classList.contains('menu-open')){setMenu(false);toggle.focus()}
  })
  document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('a'))setMenu(false)})
  header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))setMenu(false)})
  matchMedia('(max-width:1150px)').onchange=()=>setMenu(false)
}
function controls(el,label,step){
  const bar=document.createElement('div')
  bar.className='bwv-controls'
  bar.append(button('Previous '+label,'←',()=>step(-1)),button('Next '+label,'→',()=>step(1)))
  el.after(bar)
  return bar
}
const track=document.getElementById('logoTrack')
if(track){
  const box=track.parentElement
  const items=[...track.children]
  const half=items.length/2
  items.slice(half).forEach(el=>el.setAttribute('aria-hidden','true'))
  let x=0,remaining=0,last=0,hover=false,paused=reduced.matches,drag=null,delay=0,visible=false
  const width=()=>items[0].getBoundingClientRect().width
  let size=width()
  const bar=controls(box,'client',dir=>{
    remaining+=dir*size
    delay=performance.now()+3500
  })
  bar.classList.add("client-controls")
  const pause=button('Pause','Ⅱ',()=>{paused=!paused;sync()})
  function sync(){
    pause.textContent=paused?'▶':'Ⅱ'
    pause.setAttribute('aria-label',paused?'Play carousel':'Pause carousel')
  }
  bar.firstChild.after(pause)
  sync()
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync()})
  new ResizeObserver(()=>{size=width()}).observe(box)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting}).observe(box)
  box.onpointerenter=e=>{hover=e.pointerType==='mouse'}
  box.onpointerleave=()=>{hover=false}
  box.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    box.setPointerCapture(e.pointerId)
    remaining=0;drag=e.clientX
  }
  box.onpointermove=e=>{if(drag!==null&&e.isPrimary){x+=drag-e.clientX;drag=e.clientX}}
  box.onlostpointercapture=()=>{drag=null;delay=performance.now()+3000}
  function frame(now){
    const dt=Math.min(50,now-last)
    last=now
    if(visible&&size){
      if(remaining){
        const by=reduced.matches||Math.abs(remaining)<.5?remaining:remaining*(1-Math.exp(-dt/75))
        x+=by;remaining-=by
      }else if(!hover&&!paused&&drag===null&&now>delay)x+=40*dt/1000
      const length=size*half
      x=(x%length+length)%length
      track.style.transform='translate3d('+(-x)+'px,0,0)'
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
function view(items,index,video=false){
  const dialog=document.createElement('dialog')
  dialog.className='viewer'
  dialog.setAttribute('aria-label',video?'Video':'Event photos')
  const media=document.createElement(video?'iframe':'img')
  const footer=document.createElement('footer')
  const caption=document.createElement('span')
  function show(step){
    index=(index+step+items.length)%items.length
    const item=items[index]
    if(video){
      media.title=item.textContent
      media.allow='autoplay; fullscreen'
      media.src='https://www.youtube-nocookie.com/embed/'+item.dataset.video+'?autoplay=1'
    }else{
      media.src=item.src
      media.alt=item.alt
      caption.textContent=item.alt
    }
  }
  if(items.length>1){
    footer.append(button('Previous photo','←',()=>show(-1)),caption,button('Next photo','→',()=>show(1)))
    dialog.onkeydown=e=>{
      if(e.key==='ArrowRight')show(1)
      if(e.key==='ArrowLeft')show(-1)
    }
    let start
    media.ontouchstart=e=>{start=e.touches[0].clientX}
    media.ontouchend=e=>{const delta=start-e.changedTouches[0].clientX;if(Math.abs(delta)>50)show(Math.sign(delta))}
  }
  const close=button('Close','×',()=>dialog.close())
  close.className='close-view'
  footer.append(close)
  dialog.append(media,footer)
  dialog.onclose=()=>dialog.remove()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  document.body.append(dialog)
  show(0)
  dialog.showModal()
  close.focus()
}
document.querySelectorAll('[data-album]').forEach(grid=>{
  const items=[...grid.querySelectorAll('img')]
  items.forEach((img,i)=>img.parentElement.onclick=()=>view(items,i))
})
const videos=document.querySelector('.video-grid')
if(videos){
  let cards=[...videos.children]
  if(!cards.length){videos.closest('section').hidden=true;return}
  cards.forEach(card=>card.onclick=()=>view([card],0,true))
  const bar=controls(videos,'video',dir=>videos.scrollBy({left:dir*(cards[0].offsetWidth+18),behavior:reduced.matches?'instant':'smooth'}))
  function update(){
    const end=videos.scrollWidth-videos.clientWidth
    bar.hidden=end<2
    bar.firstChild.disabled=videos.scrollLeft<1
    bar.lastChild.disabled=videos.scrollLeft>=end-1
  }
  new ResizeObserver(update).observe(videos)
  videos.onscroll=update
  update()
  async function refreshVideos(){
    try{
      const response=await fetch('/api/videos',{signal:AbortSignal.timeout(9500)})
      if(!response.ok)return
      const entries=await response.json()
      if(!Array.isArray(entries)||entries.some(v=>!v||!/^[-_a-zA-Z0-9]{11}$/.test(v.id)||typeof v.title!=='string'))return
      if(videos.contains(document.activeElement)||document.querySelector('.viewer[open]'))return
      if(entries.length===cards.length&&entries.every((v,i)=>cards[i].dataset.video===v.id&&cards[i].textContent===v.title))return
      if(!entries.length){videos.closest('section').hidden=true;return}
      cards=entries.map(({id,title})=>{
        const card=button('Play '+title,'',()=>view([card],0,true))
        card.className='video-frame'
        card.dataset.video=id
        const img=new Image()
        img.alt=''
        img.loading='lazy'
        img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'
        const caption=document.createElement('span')
        caption.textContent=title
        card.append(img,caption)
        return card
      })
      videos.replaceChildren(...cards)
      update()
    }catch{
      // Keep the last published selection if YouTube is unavailable.
    }
  }
  refreshVideos()
}
})()

;(async function loadVacancies(){
  const section=document.querySelector('#positions[data-factorial]')
  if(!section)return
  section.setAttribute('aria-busy','true')
  try{
    const response=await fetch('/api/openings',{signal:AbortSignal.timeout(12000)})
    if(!response.ok)return
    const {html}=await response.json()
    if(!html||section.contains(document.activeElement))return
    const videos=document.getElementById('videos')
    const before=videos?.getBoundingClientRect().top
    const below=section.getBoundingClientRect().bottom<0
    section.innerHTML=html
    if(videos&&below){
      window.scrollBy({top:videos.getBoundingClientRect().top-before,behavior:'instant'})
    }
  }catch{
    // Keep the link to the public listings if live data cannot be verified.
  }finally{section.removeAttribute('aria-busy')}
})()
