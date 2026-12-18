import {siteText} from '../lib/site-text.mjs'
export const pages={'homepage':'Home','about-us':'About Us','services':'Services','media':'Media','join-us':'Join Us','find-us':'Find Us','news-reports':'News & Reports','privacy-policy':'Privacy Policy','cookie-policy':'Cookie Policy','terms-and-conditions':'Terms & Conditions'}
export const collections={
 highlights:{label:'Destaques',fields:{title:'Título',text:'Descrição',image:'Imagem',url:'Ligação opcional'}},
 clients:{label:'Clientes',fields:{title:'Nome do cliente',image:'Logótipo'}},
 testimonials:{label:'Testemunhos',fields:{title:'Nome',role:'Cargo e empresa',text:'Testemunho',image:'Fotografia'}},
 albums:{label:'Álbuns',fields:{title:'Título',name:'Evento',text:'Descrição',featured:'Em destaque',photos:'Fotografias'}},
 posts:{label:'Artigos e notícias',fields:{title:'Título',slug:'Endereço',category:'Categoria',date:'Data',author:'Autor',image:'Imagem de capa',summary:'Resumo',body:'Artigo',seo:'Título SEO',description:'Descrição SEO'}}
}
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const words=v=>esc(siteText(v)).replaceAll('\n','<br>')
export function address(value,image=false){
  if(typeof value!=='string'||value.length>2048||/[\s\x00-\x1f\x7f<>"'\\`]/u.test(value))return false
  if(/^\/(?![/\\])/.test(value))return true
  if(!image&&/^(#|mailto:|tel:)/i.test(value))return true
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&/^https:\/\//i.test(value)}catch{return false}
}
const fail=message=>{throw new Error(message)}
function string(v,n=500){if(typeof v!=='string'||v.length>n)fail('Texto inválido ou demasiado longo.');return v.trim()}
export function cleanCollection(key,items){
  if(!Object.hasOwn(collections,key)||!Array.isArray(items)||items.length>400)fail('Lista inválida.')
  const slugs=new Set()
  return items.map(item=>{
    const row={published:item.published===true}
    for(const field of Object.keys(collections[key].fields)){
      const val=item[field]??''
      if(field==='photos'){
        if(!Array.isArray(val)||val.length>200||val.some(url=>!address(url,true)))fail('Verifica as fotografias do álbum.')
        row.photos=val
      }else if(field==='featured')row.featured=val===true
      else if(field==='image'||field==='url'){
        if(val&&!address(val,field==='image'))fail('Usa uma ligação HTTPS ou um caminho que comece por /.')
        row[field]=val
      }else row[field]=string(val,field==='body'?60000:field==='text'?3500:field==='summary'?1200:500)
    }
    if(!row.title)fail('Preenche o título ou o nome.')
    if(key==='posts'){
      if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.slug)||slugs.has(row.slug)||row.slug.length>100)fail('O endereço deve ser único, com letras minúsculas, algarismos e hífen.')
      slugs.add(row.slug)
      if(row.published&&(!row.body||!row.date))fail('Preenche a data e o artigo antes de publicar.')
    }
    if(row.published&&key==='albums'&&!row.photos.length)fail('Adiciona pelo menos uma fotografia.')
    if(row.published&&['clients','highlights'].includes(key)&&!row.image)fail('Falta a imagem.')
    if(row.published&&key==='testimonials'&&!row.text)fail('Falta o testemunho.')
    return row
  })
}
export function changes(key,data,allowed,previous={}){
  if(Object.hasOwn(collections,key))return cleanCollection(key,data)
  if(key==='news')return data===true
  if(!Object.hasOwn(pages,key)||!data||Array.isArray(data)||typeof data!=='object')fail('Página inválida.')
  const result={}
  for(const [id,value] of Object.entries(data)){
    const field=allowed.find(f=>f.id===id)
    if(!field&&Object.hasOwn(previous,id)&&previous[id]===value&&/^[a-f0-9]{14}-[0-9]+$/.test(id)){result[id]=value;continue}
    if(!field)fail('O modelo da página mudou. Volta a abrir a página.')
    const v=string(value,field.type==='text'?6000:2048)
    if(['image','url'].includes(field.type)&&!address(v,field.type==='image'))fail('Ligação inválida. Usa HTTPS, /, #, mailto: ou tel:.')
    if(field.type==='number'&&!/^\d{1,7}$/.test(v))fail('Indica um número inteiro.')
    if(v!==field.value)result[id]=v
  }
  return result
}
