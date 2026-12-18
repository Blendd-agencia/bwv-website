import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import sharp from 'sharp'
import QRCode from 'qrcode'
import {url,enabled,publishable} from '../../../cms/conf.mjs'
import {render,initial} from '../../../cms/render.mjs'
import {pages,collections,changes} from '../../../cms/model.mjs'
import {remote,rpc,template,Problem} from '../../../cms/store.mjs'

const live=process.env.NODE_ENV==='production'
const cookie=live?'__Host-bwv':'bwv-local'
const options={httpOnly:true,secure:live,path:'/',sameSite:'strict'}
function response(data,status=200,session){
 const r=NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}})
 if(session!==undefined)r.cookies.set(cookie,session,{...options,maxAge:session?3300:0})
 return r
}
const denied=()=>new Problem(401,'Confirma os dados de acesso e a autorização desta conta.')
async function login({email,password}){
 if(typeof email!=='string'||typeof password!=='string'||!email||!password)throw denied()
 const {access_token:token,user}=await remote('/auth/v1/token?grant_type=password',null,{email,password})
 if(!token||!await rpc('role',token))throw denied()
 const factor=user.factors?.find(f=>f.factor_type==='totp'&&f.status==='verified')
 if(factor)return response({factor:factor.id},200,token)
 if(temporary.test(password))return response({setup:true},200,token)
 return enroll(user,token)
}
const temporary=/^BWV-[A-Za-z0-9_-]{32}$/
async function activate(token,{newPassword}){
 if(!await rpc('role',token))throw denied()
 if(typeof newPassword!=='string'||newPassword.length<14||Buffer.byteLength(newPassword)>72||temporary.test(newPassword))throw new Problem(400,'Usa entre 14 e 72 caracteres, sem ultrapassar 72 bytes.')
 const account=await remote('/auth/v1/user',token)
 if(account.factors?.some(f=>f.status==='verified'))throw denied()
 const user=await remote('/auth/v1/user',token,{password:newPassword},{method:'PUT'})
 return enroll(user,token)
}
async function enroll(user,token){
 for(const f of user.factors||[]){
   if(f.status==='unverified'&&f.factor_type==='totp')await remote('/auth/v1/factors/'+f.id,token,undefined,{method:'DELETE'})
 }
 const created=await remote('/auth/v1/factors',token,{factor_type:'totp',issuer:'BWV',friendly_name:'BWV Editorial'})
 return response({factor:created.id,qr:await QRCode.toDataURL(created.totp.uri)},200,token)
}
async function verify(token,{factor,code}){
 if(!/^[a-f0-9-]{36}$/i.test(factor)||!/^\d{6}$/.test(code))throw denied()
 const prefix='/auth/v1/factors/'+factor
 const challenge=await remote(prefix+'/challenge',token,{})
 const session=await remote(prefix+'/verify',token,{challenge_id:challenge.id,code})
 if(!session.access_token)throw denied()
 await rpc('workspace',session.access_token)
 return response({ok:true},200,session.access_token)
}
async function upload(req,token){
 await rpc('workspace',token)
 const data=Buffer.from(await req.arrayBuffer())
 if(data.length>4000000)throw new Problem(413,'Escolhe uma imagem até 4 MB.')
 let image
 try{
  const file=sharp(data,{limitInputPixels:26000000})
  const meta=await file.metadata()
  if(!['jpeg','png','webp'].includes(meta.format))throw Error()
  image=await file.rotate().resize({width:2400,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer()
 }catch{throw new Problem(400,'Usa uma fotografia JPEG, PNG ou WebP válida.')}
 const name='bwv-images/'+randomUUID()+'.webp'
 await remote('/storage/v1/object/'+name,token,undefined,{method:'POST',body:image,headers:{apikey:publishable,Authorization:'Bearer '+token,'Content-Type':'image/webp'}})
 return response({src:url+'/storage/v1/object/public/'+name})
}
export async function POST(req){
 try{
  if(!enabled)return response({error:'Acesso ainda por ativar.'},503)
  const origin=req.headers.get('origin')
  if(!origin||origin!==(live?'https://':'http://')+req.headers.get('host')||req.headers.get('x-bwv')!=='editor')return response({error:'Pedido inválido.'},403)
  const token=req.cookies.get(cookie)?.value
  const type=req.headers.get('content-type')||''
  const length=Number(req.headers.get('content-length'))
  if(!length||length>(type.startsWith('image/')?4000000:1000000))throw new Problem(413,'Pedido demasiado grande.')
  if(type.startsWith('image/')&&token)return await upload(req,token)
  if(!type.startsWith('application/json'))throw new Problem(415,'Formato inválido.')
  const body=await req.json()
  const {action,key}=body
  if(action==='login')return await login(body)
  if(action==='logout'){
   if(token)await remote('/auth/v1/logout?scope=local',token,{}).catch(()=>{})
   return response({ok:true},200,'')
  }
  if(!token)throw denied()
  if(action==='activate')return await activate(token,body)
  if(action==='verify')return await verify(token,body)
  const {records,role}=await rpc('workspace',token)
  const state=Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v.data]))
  if(action==='index')return response({role,pages,collections,news:state.news===true,hasPublishedPost:state.posts?.some(p=>p.published===true)||false,versions:Object.fromEntries(Object.entries(records).map(([k,v])=>[k,{changed:v.changed,version:v.version}])),counts:Object.fromEntries(Object.keys(collections).map(k=>[k,(state[k]||initial(k)).length]))})
  const isPage=Object.hasOwn(pages,key)
  if(!isPage&&!Object.hasOwn(collections,key)&&key!=='news')throw new Problem(400,'Conteúdo desconhecido.')
  const version=records[key]?.version||0
  if(action==='history'){
   const previous=await rpc('previous',token,{k:key})
   if(version)previous.push({version:0,data:initial(key)})
   return response(previous)
  }
  const source=isPage?await template(key):''
  const page=isPage?render(source,key,state,true):{}
  if(action==='read')return response({...page,data:state[key]??initial(key),version})
  let payload
  try{payload=changes(key,body.data,page.fields,state[key])}catch(e){throw new Problem(400,e.message)}
  if(action==='preview'){
   const next={...state,[key]:payload}
   const target=isPage?key:key==='albums'?'media':key==='posts'?'news-reports':'homepage'
   const slug=key==='posts'?payload[body.index]?.slug:''
   if(key==='posts'){next.news=true;next.posts=payload.map((p,i)=>({...p,published:p.published||i===body.index}))}
   const result=render(await template(target),target,next,isPage,slug)
   return response({html:result.html})
  }
  if(action!=='save'||!Number.isInteger(body.version))throw new Problem(400,'Operação inválida.')
  if(key==='news'&&role!=='admin')throw new Problem(403,'Apenas administradores podem alterar a navegação.')
  const saved=await rpc('save',token,{k:key,expected:body.version,payload})
  return response({version:saved})
 }catch(e){return e instanceof Problem?response({error:e.message},e.status):response({error:'Não foi possível concluir o pedido. Tenta novamente.'},503)}
}
