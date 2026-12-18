const app=document.querySelector('#app'),modal=document.querySelector('#modal')
const $=(s,root=document)=>root.querySelector(s)
const all=(s,root=document)=>[...root.querySelectorAll(s)]
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(id,label,style='')=>`<button type="button" class="${style}" id="${id}">${label}</button>`
const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=async()=>{try{await fn()}catch(e){notice(e.message)}}}
const brand='<img src="/brand/bwv-logo-white.svg" alt="BWV">'
const names={homepage:'Página inicial','about-us':'Sobre a BWV',services:'Serviços',media:'Eventos e fotografias','join-us':'Recrutamento e vídeos','find-us':'Contactos','news-reports':'Notícias e relatórios','privacy-policy':'Privacidade','cookie-policy':'Cookies','terms-and-conditions':'Termos e condições'}
const dates=v=>new Date(v).toLocaleString('pt-PT',{dateStyle:'short',timeStyle:'short'})
let info,key,record,data,dirty=false,saving=false,timer,selected=0,frame,active,editing=true,serial=0
function notice(text){
  clearTimeout(timer)
  const el=modal.open?$('#alert',modal):$('#notice')
  if(!el)return
  el.textContent=text
  timer=setTimeout(()=>el.textContent='',5500)
}
function popup(title,body,large=false){
  modal.className=large?'large':''
  modal.innerHTML=`<div class="row between"><h2>${esc(title)}</h2>${btn('dismiss','Fechar')}</div><p class="error" id="alert"></p>${body}`
  if(!modal.open)modal.showModal()
  on('dismiss',()=>modal.close())
}
async function request(action,options={},file){
  const res=await fetch('/api/cms',{method:'POST',headers:{'Content-Type':file?.type||'application/json','X-BWV':'editor'},body:file||JSON.stringify({action,...options})})
  const result=await res.json().catch(()=>({}))
  if(!res.ok){
    if(res.status===401&&info&&action!=='logout'&&!modal.open)login(true)
    throw Error(result.error||'Não foi possível concluir o pedido.')
  }
  return result
}
function login(renew=false){
  const form=`<form class="stack" id="access"><h2>${renew?'Renovar sessão':'Gestão do site'}</h2><p>Entra com a tua conta de edição.</p>
  <label>Email<input type="email" name="email" autocomplete="username" required></label>
  <label>Palavra-passe<input type="password" name="password" autocomplete="current-password" required></label>
  <p class="error" role="alert"></p><button class="primary">Continuar</button></form>`
  if(renew)popup('BWV',form)
  else app.innerHTML='<main class="login"><div class="stack">'+brand+'<div class="panel">'+(document.body.dataset.configured==='true'?form:'<h2>Gestão do site</h2><p>Acesso reservado. A ativação da equipa editorial está pendente.</p>')+'</div></div></main>'
  const el=$('#access')
  if(!el)return
  let factor,setup=false
  el.onsubmit=async e=>{
    e.preventDefault()
    const submit=$('button',el)
    submit.disabled=true
    try{
      const values=Object.fromEntries(new FormData(el))
      if(!factor){
        if(setup&&values.newPassword!==values.confirm)throw Error('As duas palavras-passe devem ser iguais.')
        const result=setup?await request('activate',{newPassword:values.newPassword}):await request('login',values)
        if(result.setup){
          setup=true
          el.innerHTML='<h2>Primeiro acesso</h2><p>Escolhe uma palavra-passe exclusiva com pelo menos 14 caracteres.</p><label>Nova palavra-passe<input name="newPassword" type="password" minlength="14" maxlength="72" autocomplete="new-password" required></label><label>Confirmar palavra-passe<input name="confirm" type="password" autocomplete="new-password" required></label><p class="error"></p><button class="primary">Definir palavra-passe</button>'
          $('input',el).focus()
          return
        }
        factor=result.factor
        el.innerHTML='<h2>Verificação em dois passos</h2>'+(result.qr?'<p>Adiciona esta conta à tua aplicação de autenticação.</p><img class="qr" alt="Código de ativação" src="'+esc(result.qr)+'">':'')+'<label>Código da aplicação<input required name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"></label><p class="error"></p><button class="primary">Entrar</button>'+btn('restart','Voltar')
        on('restart',()=>login(renew))
        $('input',el).focus()
      }else{
        await request('verify',{factor,...values})
        if(renew){modal.close();notice('Sessão renovada. Podes guardar as alterações.')}
        else await home()
      }
    }catch(err){$('.error',el).textContent=err.message}finally{submit.disabled=false}
  }
}
function changed(){
  dirty=true
  if($('#save'))$('#save').disabled=false
  if($('#state'))$('#state').textContent='Alterações por guardar'
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
function leave(){return !saving&&(!dirty||confirm('Sair sem guardar as alterações?'))}
async function home(){
  const index=await request('index')
  info=index;key=null;dirty=false
  const row=(k,name,hint)=>`<button class="entry" data-open="${k}"><span>${esc(name)}<small>${esc(hint)}</small></span><b>→</b></button>`
  app.innerHTML=`<header class="top">${brand}<p>Gestão do site</p>${btn('logout','Terminar sessão')}</header>
   <main class="wrap stack"><div class="row between"><h1>O que queres editar?</h1><a class="action" href="/" target="_blank" rel="noopener">Ver site ↗</a></div>
   <div class="layout"><section class="panel stack"><h2>Páginas</h2><input id="search" type="search" placeholder="Procurar página…" aria-label="Procurar página">
   <nav id="pages">${Object.entries(info.pages).map(([k,name])=>row(k,name,names[k]+(k==='news-reports'&&!info.news?' · Oculta':'')+(info.versions[k]?' · '+dates(info.versions[k].changed):''))).join('')}</nav></section>
   <div class="stack"><section class="panel stack"><h2>Conteúdos</h2><nav>${Object.entries(info.collections).map(([k,c])=>row(k,c.label,info.counts[k]+' registos')).join('')}</nav>
   <div class="row between"><span class="tag">News &amp; Reports · ${info.news?'Ativa':'Oculta'}</span>${info.role==='admin'?btn('toggle',info.news?'Desativar':'Ativar'):''}</div></section>
   <section class="panel stack"><h2>Atualizações automáticas</h2><p>Altera as vagas e os vídeos na plataforma de origem.</p>
   <div class="row"><a class="action" target="_blank" rel="noopener" href="https://app.factorialhr.com/recruitment">Factorial ↗</a><a class="action" target="_blank" rel="noopener" href="https://www.youtube.com/playlist?list=PLbJ6PXRQNGvw">YouTube ↗</a></div></section>
   <div class="warning">Antes do lançamento, validar os textos legais e a ligação do formulário de contacto. ${info.counts.posts?'':'A área de notícias ainda não tem artigos.'}</div></div></div></main>`
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  $('#search').oninput=e=>all('#pages button').forEach(el=>el.hidden=!norm(el.innerText||el.textContent).includes(norm(e.target.value)))
  $('#search').onkeydown=e=>{if(e.key==='Enter')$('#pages button:not([hidden])')?.click()}
  bindOpen()
  on('logout',async()=>{await request('logout');info=null;login()})
  on('toggle',async()=>{
    if(!info.news&&!info.hasPublishedPost){notice('Cria e publica um artigo antes de ativar a secção.');return}
    if(!confirm((info.news?'Ocultar':'Mostrar')+' News & Reports no menu e na página inicial?'))return
    await request('save',{key:'news',data:!info.news,version:info.versions.news?.version||0})
    await home()
  })
}
function bindOpen(){all('[data-open]').forEach(el=>el.onclick=()=>openKey(el.dataset.open).catch(e=>notice(e.message)))}
async function openKey(k,force=false){
  if(!force&&!leave())return
  const result=await request('read',{key:k})
  key=k;record=result;data=structuredClone(record.data);dirty=false;selected=0;active=null;editing=true;serial++
  if(info.pages[key])editor()
  else manager()
  scrollTo(0,0)
}
function toolbar(page){
  const name=page?'<select id="jump" aria-label="Mudar de página">'+Object.entries(info.pages).map(([id,label])=>`<option value="${id}" ${key===id?'selected':''}>${esc(label)}</option>`).join('')+'</select>':'<strong>'+info.collections[key].label+'</strong>'
  return `<header class="bar">${btn('back','← Início')}${name}${page?btn('mobile','Telemóvel')+btn('mode','Pré-visualizar'):''}<div class="grow"></div><small id="state">${dirty?'Alterações por guardar':'Versão '+record.version}</small>${btn('history','Histórico')}${btn('save','Guardar','primary')}</header>`
}
function bindBar(){
  $('#save').disabled=!dirty
  on('back',async()=>{if(leave())await home()})
  on('save',save)
  on('history',async()=>{
    const history=await request('history',{key})
    popup('Histórico','<p>Ao abrir uma versão anterior, podes revê-la antes de guardar.</p><div class="stack">'+history.map((h,i)=>`<button data-version="${i}">${h.version?'Versão '+h.version+' · '+dates(h.changed):'Versão original'}</button>`).join('')+(history.length?'':'Ainda não há alterações.')+'</div>')
    all('[data-version]',modal).forEach(b=>b.onclick=async()=>{
      if(!leave())return
      data=structuredClone(history[b.dataset.version].data);selected=0;modal.close();changed()
      if(info.pages[key]){editing=true;await reloadPage()}else manager()
    })
  })
}
async function save(){
 if(saving||!dirty)return
 saving=true
 const el=$('#save');el.disabled=true
 const current=JSON.stringify(data)
 try{
   const result=await request('save',{key,version:record.version,data})
   record.version=result.version;record.data=JSON.parse(current)
   dirty=current!==JSON.stringify(data)
   if(!dirty)$('#state').textContent='Versão '+record.version
   notice(dirty?'Versão guardada. Existem alterações mais recentes.':key==='posts'&&!info.news?'Guardado. A secção pública continua oculta.':'Alterações guardadas.')
 }finally{saving=false;el.disabled=!dirty}
}
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();save().catch(e=>notice(e.message))}})
function picker(parent,id,value,update){
  parent.innerHTML=`<div class="stack picker">${value?'<img alt="" src="'+esc(value)+'">':''}<input aria-label="Endereço da imagem" type="url" value="${esc(value)}" placeholder="https://…"><label>Carregar imagem pública<input type="file" accept="image/png,image/webp,image/jpeg"></label><small>JPG, PNG ou WebP · Até 4 MB</small></div>`
  const input=$('[type=url]',parent)
  input.onchange=()=>{update(input.value);picker(parent,id,input.value,update)}
  $('[type=file]',parent).onchange=async e=>{
    const f=e.target.files[0];if(!f)return
    if(f.size>4000000)return notice('O ficheiro excede 4 MB.')
    e.target.disabled=true
    try{const r=await request('upload',{},f);if(parent.isConnected){update(r.src);picker(parent,id,r.src,update)}}catch(err){notice(err.message)}finally{e.target.disabled=false}
  }
}
function editor(){
 app.innerHTML='<div class="editor">'+toolbar(true)+'<div class="space"><div class="canvas"><iframe title="Página em edição"></iframe></div><aside class="stack"></aside></div></div>'
 bindBar()
 $('#jump').onchange=async e=>{const target=e.target.value;e.target.value=key;try{await openKey(target)}catch(err){notice(err.message)}}
 on('mobile',()=>{$('#mobile').textContent=$('.canvas').classList.toggle('mobile')?'Computador':'Telemóvel'})
 on('mode',async()=>{editing=!editing;$('#mode').textContent=editing?'Pré-visualizar':'Editar';$('aside').hidden=!editing;await reloadPage()})
 frame=$('iframe')
 mount(record.html)
}
async function reloadPage(){
 const id=++serial
 const {html}=await request('preview',{key,data})
 if(id===serial)mount(html,frame.contentWindow.scrollY)
}
function mount(html,y=0){
 frame.onload=()=>{
  const doc=frame.contentDocument
  if(!doc||!doc.body)return
  const style=doc.createElement('style')
  style.textContent='html{scroll-behavior:auto!important}'+(editing?`
   [data-bwv-text],[data-bwv-url],[data-bwv-image],[data-bwv-number],[data-collection]{cursor:pointer}
   [data-bwv-text]:hover,[data-bwv-url]:hover,[data-bwv-image]:hover,[data-bwv-number]:hover,[data-collection]:hover,[data-selected]{outline:2px solid #35b5d3!important;outline-offset:3px}
   [contenteditable]{cursor:text;white-space:pre-wrap}
   .hero-media{pointer-events:none}
   .reveal,.scroll-reveal{opacity:1!important;transform:none!important}
   .hero-track,.test-cards{transition:none!important}
  `:'')
  doc.head.append(style)
  doc.addEventListener('submit',e=>e.preventDefault(),true)
  doc.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();save().catch(e=>notice(e.message))}})
  doc.addEventListener('click',e=>{
    if(e.target.closest('a,button[type=submit],.feature-story,.side-story')){e.preventDefault();e.stopPropagation()}
    if(!editing)return
    const collection=e.target.closest('[data-collection]')
    if(collection){e.stopPropagation();openKey(collection.dataset.collection).catch(err=>notice(err.message));return}
    const el=e.target.closest('[data-bwv-text],[data-bwv-url],[data-bwv-image],[data-bwv-number]')
    if(!el)return
    e.preventDefault();e.stopPropagation()
    if(active!==el)select(el)
  },true)
  active=null
  if(editing)outline()
  doc.defaultView.scrollTo(0,y)
 }
 frame.srcdoc=html
}
const val=f=>data[f.id]??f.value
function outline(){
 const side=$('aside')
 const related=key==='homepage'?['highlights','clients','testimonials']:key==='media'?['albums']:key==='news-reports'?['posts']:[]
 side.innerHTML='<h2>Editar página</h2><p>Clica no texto, botão ou imagem na página. Também podes procurar um elemento aqui.</p><div class="row">'+btn('seo','SEO')+related.map(id=>'<button data-open="'+id+'">'+info.collections[id].label+'</button>').join('')+'</div><input id="filter" placeholder="Procurar texto ou ligação…" type="search"><div id="outline"></div>'
 bindOpen()
 on('seo',()=>select(frame.contentDocument.head,true))
 const items=record.fields.filter(f=>!['alt','title','description'].includes(f.type))
 $('#outline').innerHTML=items.map((f,i)=>`<button class="entry" data-field="${i}"><small>${esc(f.label)}</small>${esc(f.type==='image'?'Imagem '+(i+1):val(f))}</button>`).join('')
 $('#filter').oninput=e=>all('[data-field]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 all('[data-field]').forEach(b=>b.onclick=()=>{
  const f=items[b.dataset.field],el=frame.contentDocument.querySelector('[data-bwv-'+f.type+'="'+f.id+'"]')
  if(el){el.scrollIntoView({block:'center'});select(el)}
 })
}
function clearActive(){
 if(!active)return
 active.removeAttribute('contenteditable')
 active.removeAttribute('data-selected')
 active.oninput=null
 active=null
}
function select(el,seo=false){
 clearActive()
 active=el
 const fields=record.fields.filter(f=>seo?['title','description'].includes(f.type):el.getAttribute('data-bwv-'+f.type)===f.id)
 if(!seo)el.dataset.selected='true'
 const side=$('aside')
 side.innerHTML='<div class="row between"><h2>'+(seo?'SEO':'Elemento')+'</h2>'+btn('list','Voltar')+'</div>'
 on('list',()=>{clearActive();outline()})
 const text=fields.find(f=>f.type==='text')
 const simple=text&&[...el.children].every(n=>n.tagName==='BR')&&!el.closest('button, a, label')
 function assign(f,value){
   data[f.id]=value;changed()
   if(f.type==='number')el.textContent=value+(el.dataset.suffix||'')
   if(f.type==='image'&&/^(https:\/\/|\/(?!\/))/.test(value)){
     if(el.tagName==='IMG')el.src=value
     else if(!/[()"';\\]/.test(value))el.style.backgroundImage=getComputedStyle(el).backgroundImage.replace(/url\(.*?\)/,()=>'url("'+value+'")')
   }
   if(f.type==='text'){
    if(simple)el.innerText=value
    else{
      const group=[...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()||n.nodeName==='BR')
      while(group[0]?.nodeName==='BR')group.shift()
      if(group.at(-1)?.textContent.trim()==='.'&&group.at(-1).previousSibling?.tagName==='STRONG')group.pop()
      if(group.length){
        for(const n of group.slice(1))n.remove()
        group[0].replaceWith(...value.split('\n').flatMap((t,i)=>[...(i?[el.ownerDocument.createElement('br')]:[]),el.ownerDocument.createTextNode(t+' ')]))
      }
    }
   }
 }
 for(const f of fields){
  const block=document.createElement('div')
  side.append(block)
  if(f.type==='image'){picker(block,f.id,val(f),v=>assign(f,v));continue}
  const multi=['text','description'].includes(f.type)
  block.innerHTML='<label>'+esc(f.label)+(multi?'<textarea rows="5"></textarea>':'<input>')+'</label>'
  const input=$('input,textarea',block)
  input.value=val(f)
  input.oninput=()=>assign(f,input.value)
  if(simple&&f===text){
   el.contentEditable='plaintext-only'
   el.oninput=()=>{data[f.id]=el.innerText;input.value=el.innerText;changed()}
   el.focus({preventScroll:true})
  }
 }
 if(simple)side.insertAdjacentHTML('beforeend','<small>Podes escrever diretamente na página ou usar o campo acima.</small>')
 side.insertAdjacentHTML('beforeend',btn('undoField','Repor elemento'))
 on('undoField',async()=>{for(const f of fields){if(record.data[f.id]===undefined)delete data[f.id];else data[f.id]=record.data[f.id]}changed();await reloadPage()})
 side.scrollTop=0
}
function manager(){
 const config=info.collections[key],item=data[selected],title=config.label
 const order=key==='posts'?'Os artigos publicados surgem por data, do mais recente para o mais antigo.':'A ordem da lista define a ordem de apresentação.'
 app.innerHTML=toolbar(false)+`<main class="wrap stack"><div class="row between"><h1>${title}</h1>${btn('add','+ Adicionar','primary')}</div>
 <p>${key==='posts'&&!info.news?'News & Reports está oculta. Podes preparar artigos em privado. ':''}${order}</p>
 ${data.some(x=>/lorem ipsum|nome completo/i.test(x.title+x.text))?'<div class="warning">Há conteúdo de demonstração nesta lista. Substitui-o antes do lançamento.</div>':''}
 <div class="manage"><nav class="panel"><input type="search" id="filter" aria-label="Pesquisar" placeholder="Pesquisar…">
 ${data.map((x,i)=>`<button class="entry ${i===selected?'selected':''}" data-item="${i}">${x.image||x.photos?.[0]?'<img alt="" src="'+esc(x.image||x.photos[0])+'">':''}<span>${esc(x.title||'Sem título')}<small>${x.published?'Publicado':'Rascunho'}${x.featured?' · Destaque':''}</small></span></button>`).join('')||'<p>Sem registos.</p>'}</nav>
 <section class="panel stack" id="fields">${item?'<div class="row">'+(key==='posts'?'':btn('up','↑ Subir')+btn('down','↓ Descer'))+btn('preview','Pré-visualizar')+btn('remove','Remover','danger')+'</div>':'<p>Adiciona o primeiro registo para começar.</p>'}</section></div></main>`
 bindBar()
 $('#filter').oninput=e=>all('[data-item]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 all('[data-item]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.item);manager()})
 function redraw(i){selected=i;changed();manager()}
 on('add',()=>{data.unshift({title:'',published:false,photos:[],date:new Date().toISOString().slice(0,10)});redraw(0);$('#fields input[type=text]')?.focus()})
 if(!item)return
 on('remove',()=>{if(confirm('Remover este registo ao guardar?')){data.splice(selected,1);redraw(Math.max(0,selected-1))}})
 function move(to){if(to>=0&&to<data.length){data.splice(to,0,...data.splice(selected,1));redraw(to)}}
 on('up',()=>move(selected-1));on('down',()=>move(selected+1))
 on('preview',async()=>{
   const result=await request('preview',{key,index:selected,data:data.map((row,i)=>i===selected?{...row,published:true}:row)})
   popup('Pré-visualização','<iframe title="Pré-visualização" sandbox="allow-scripts"></iframe>',true)
   $('iframe',modal).srcdoc=result.html
 })
 const fields=$('#fields')
 for(const [name,label] of Object.entries({...config.fields,published:'Publicado'})){
  const box=document.createElement('div')
  fields.append(box)
  if(name==='image'){picker(box,name,item.image||'',v=>{item.image=v;changed()});continue}
  if(name==='photos'){photos(box,item);continue}
  const check=['published','featured'].includes(name)
  const multi=['text','summary','body','description'].includes(name)
  box.innerHTML='<label class="'+(check?'check':'')+'">'+esc(label)+(multi?'<textarea rows="'+(name==='body'?14:4)+'"></textarea>':'<input type="'+(check?'checkbox':name==='date'?'date':'text')+'">')+'</label>'
  if(name==='body')box.insertAdjacentHTML('beforeend','<small>Separa parágrafos com uma linha em branco e começa os subtítulos com ## seguido de espaço.</small>')
  if(name==='featured')box.insertAdjacentHTML('beforeend','<small>Os dois primeiros álbuns publicados com destaque ficam no topo.</small>')
  if(name==='slug')box.insertAdjacentHTML('beforeend','<small>/news-reports/… · Alterar este valor muda a ligação.</small>')
  const field=$('textarea,input',box)
  field.name=name
  if(check)field.checked=Boolean(item[name]);else field.value=item[name]||''
  field.oninput=()=>{
    item[name]=check?field.checked:field.value
    if(name==='title'){
      const entry=$('.entry.selected span')
      entry.firstChild.textContent=item.title||'Sem título'
      const slug=$('[name=slug]')
      if(slug&&!item.slug)slug.placeholder=slugify(item.title)
    }
    if(name==='published')$('.entry.selected small').textContent=item.published?'Publicado':'Rascunho'
    changed()
  }
  if(name==='title'&&key==='posts')field.onblur=()=>{if(!item.slug)item.slug=$('[name=slug]').value=slugify(item.title)}
 }
}
function slugify(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,100).replace(/^-|-$/g,'')}
function photos(box,item){
 const list=item.photos
 box.innerHTML='<h3>Fotografias</h3><small>A primeira imagem é a capa.</small><div class="photos">'+list.map((url,i)=>`<div><img src="${esc(url)}" alt="Foto ${i+1}"><div class="row"><button data-left="${i}" aria-label="Mover para a esquerda">←</button><button data-right="${i}" aria-label="Mover para a direita">→</button><button data-del="${i}" aria-label="Remover fotografia">×</button></div></div>`).join('')+'</div><label>Adicionar imagens públicas<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label><div class="row"><input aria-label="URL da fotografia" placeholder="https://…">'+btn('addPhoto','Adicionar por URL')+'</div>'
 all('[data-left],[data-right],[data-del]',box).forEach(b=>b.onclick=()=>{
  const i=Number(Object.values(b.dataset)[0])
  if(b.hasAttribute('data-del'))list.splice(i,1)
  else list.splice(Math.max(0,i+(b.hasAttribute('data-left')?-1:1)),0,...list.splice(i,1))
  changed();photos(box,item)
 })
 on('addPhoto',()=>{const v=$('[aria-label="URL da fotografia"]',box).value.trim();if(!/^https:\/\//.test(v))return notice('Indica um URL HTTPS.');list.push(v);changed();photos(box,item)})
 $('input[type=file]',box).onchange=async e=>{
  const files=[...e.target.files]
  try{
   for(const f of files){if(f.size>4000000)throw Error('Imagem demasiado grande.');notice('A carregar '+f.name);list.push((await request('upload',{},f)).src);changed()}
   notice('Fotografias carregadas. Guarda o álbum.')
  }catch(err){notice(err.message)}finally{photos(box,item)}
 }
}
if(document.body.dataset.configured==='true')home().catch(()=>login())
else login()
