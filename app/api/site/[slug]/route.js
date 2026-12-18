import {template,published} from '../../../../cms/store.mjs'
import {render} from '../../../../cms/render.mjs'
import {pages} from '../../../../cms/model.mjs'
export const dynamic='force-dynamic'
export async function GET(req,{params}){
 const {slug}=await params
 const post=slug.startsWith('article-')?slug.slice(8):slug==='youth-irs-2025'?'youth-irs-2025':''
 const key=post?'news-reports':slug
 if(!Object.hasOwn(pages,key))return new Response(null,{status:404})
 const state=await published().catch(()=>null)
 if(!state)return new Response("Temporarily unavailable",{status:503,headers:{"Cache-Control":"no-store","Retry-After":"30"}})
 if(key==='news-reports'&&!state?.news)return new Response(null,{status:307,headers:{Location:'/', 'Cache-Control':'no-store'}})
 const source=await template(key)
 const page=render(source,key,state||{},false,post)
 if(!page)return new Response('Not found',{status:404})
 return new Response(page.html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'strict-origin-when-cross-origin'}})
}
