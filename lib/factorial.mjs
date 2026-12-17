import {parse} from 'node-html-parser'
import {createHash} from 'node:crypto'

export const origin='https://bwv.factorialhr.pt'
const clean=node=>node?.text.replace(/\s+/g,' ').trim()||''
const localPath=href=>{
  if(!href)return ''
  try{
    const url=new URL(href,origin)
    return url.origin===origin?url.pathname.replace(/\/$/,''):''
  }catch{return ''}
}

export function listings(html){
  const root=parse(html).querySelector('#jobs')
  if(!root?.querySelector('h2'))throw Error('Missing careers section')
  const paths=new Map()
  for(const a of root.querySelectorAll('a[href]')){
    const path=localPath(a.getAttribute('href'))
    if(!/^\/job_posting\/[\w-]+$/.test(path))continue
    paths.set(path,clean(a.closest('li')?.querySelector('span div')))
  }
  if(!paths.size && (root.querySelector('[data-job-postings-url]')||
    (!root.querySelector('a[href$="/apply"]')&&!root.querySelector('[data-controller="job-filters"]')&&!/sem vagas|no open positions|não temos vagas/i.test(clean(root))))){
    throw Error('Cannot verify vacancy list')
  }
  return [...paths].map(([path,title])=>({path,title}))
}

export function readJob(html,path,translations=[]){
  const doc=parse(html)
  const title=clean(doc.querySelector('h1'))
  const body=doc.querySelector('.styledText')
  const apply=path.replace('/job_posting/','/apply/')
  if(!title||!body||!doc.querySelectorAll('a[href]').some(a=>localPath(a.getAttribute('href'))===apply))throw Error('Incomplete job')
  const url=origin+apply
  const meta=doc.querySelectorAll('li span.align-middle.mr-2.ml-2').map(clean).slice(0,3)
  const fingerprint=createHash('sha256').update(JSON.stringify([title,meta,clean(body)])).digest('hex')
  const translation=translations.find(t=>t.url===url&&t.fingerprint===fingerprint)
  if(translation)return {...translation,url}
  const blocks=body.childNodes.filter(n=>clean(n)).map(n=>
    ['UL','OL'].includes(n.tagName)?n.querySelectorAll('li').map(clean):clean(n))
  return {title,url,blocks,contract:meta[0],schedule:meta[1],location:meta[2],fingerprint}
}

async function download(path,signal){
  const response=await fetch(origin+path,{signal,redirect:'error',cache:'no-store',headers:{'Accept-Language':'pt-PT'}})
  if(!response.ok)throw Error('Portal unavailable')
  return response.text()
}
export async function syncJobs(translations,read=download){
  const signal=AbortSignal.timeout(8500)
  const records=listings(await read('/',signal))
  const jobs=[]
  for(let i=0;i<records.length;i+=4){
    jobs.push(...await Promise.all(records.slice(i,i+4).map(async ({path,title})=>{
      try{return readJob(await read(path,signal),path,translations)}
      catch{return {title:title||'View position',listing:origin+path}}
    })))
  }
  return jobs
}
