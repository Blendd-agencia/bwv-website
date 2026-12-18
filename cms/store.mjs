import {enabled,url,publishable} from './conf.mjs'
import {pages} from './model.mjs'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
export function template(key){
  if(!Object.hasOwn(pages,key))throw Error('Página desconhecida')
  return readFile(path.join(process.cwd(),'public',key+'.html'),'utf8')
}
export class Problem extends Error{
  constructor(status,message){super(message);this.status=status}
}
export async function remote(path,token,body,options={}){
  if(!enabled)throw new Problem(503,'O acesso ainda não está configurado.')
  const headers={apikey:publishable,'content-type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const r=await fetch(url+path,{method:body===undefined?'GET':'POST',cache:'no-store',signal:AbortSignal.timeout(8500),headers,body:body===undefined?undefined:JSON.stringify(body),...options})
  if(r.status===204)return null
  const data=await r.json().catch(()=>null)
  if(!r.ok){
    if(data?.code==='40001')throw new Problem(409,'Outra pessoa guardou alterações. Copia o teu trabalho e recarrega a página.')
    if(r.status===429)throw new Problem(429,'Demasiadas tentativas. Tenta novamente mais tarde.')
    if(r.status>=500)throw new Problem(503,'Serviço indisponível. Tenta novamente.')
    throw new Problem(401,'Dados inválidos, sessão expirada ou acesso não autorizado.')
  }
  return data
}
export const rpc=(name,token,body={})=>remote('/rest/v1/rpc/bwv_'+name,token,body)
export async function published(){
  if(!enabled)return {}
  const data=await rpc('public',null)
  return data||{}
}
