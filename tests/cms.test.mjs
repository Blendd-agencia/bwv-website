import test from 'node:test'
import assert from 'node:assert/strict'
import {parse} from 'node-html-parser'
import {changes,pages,address} from '../cms/model.mjs'
import {render,initial} from '../cms/render.mjs'
import {template} from '../cms/store.mjs'

test('Public pages have no editor fields or hidden navigation',async()=>{
 for(const key of Object.keys(pages)){
  const src=await template(key)
  const {fields}=render(src,key,{},true)
  assert.ok(fields.length>0)
  assert.equal(new Set(fields.map(f=>f.id)).size,fields.length)
  const doc=parse(render(src,key).html)
  assert.equal(doc.querySelector('[data-bwv-text],#news,a[href^="/news-reports"]'),null)
 }
})
test('Update a heading and a CTA without changing structure',async()=>{
 const src=await template('homepage')
 const d=parse(render(src,'homepage',{},true).html)
 const h=d.querySelector('h1'),a=d.querySelector('.hero-copy .btn')
 const saved={[h.getAttribute('data-bwv-text')]:'One\nTwo <script>alert(1)</script>',[a.getAttribute('data-bwv-url')]:'/find-us',[a.getAttribute('data-bwv-text')]:'Contact'}
 const page=parse(render(src,'homepage',{homepage:saved}).html)
 assert.ok(page.querySelector('h1 br'))
 assert.equal(page.querySelector('h1 script'),null)
 assert.equal(page.querySelector('.hero-copy .btn').getAttribute('href'),'/find-us')
 assert.ok(page.querySelector('.hero-copy .btn .arrow'))
 assert.match(page.querySelector('.hero-copy .btn').text,/Contact/)
})
test('Reject unsafe links, duplicate slugs and unknown fields',()=>{
 for(const v of ['javascript:alert(1)','//example.org','data:text/html,test','/\\evil','https://a.com/"'])assert.equal(address(v),false)
 assert.throws(()=>changes('homepage',{a:'bad'},[]))
 const item={title:'Test',slug:'test'}
 assert.throws(()=>changes('posts',[item,item]))
})
test('Hide unpublished items and reject closed news URLs',async()=>{
 const src=await template('news-reports')
 const item={title:'Title',slug:'news',date:'2026-01-01',body:'Body'}
 const article=(news,published)=>render(src,'news-reports',{news,posts:[{...item,published}]},false,'news')
 assert.equal(article(false,true),null)
 assert.equal(article(true,false),null)
 assert.match(article(true,true).html,/Body/)
 for(const k of ['clients','highlights','testimonials','albums'])assert.ok(changes(k,initial(k)).length)
})
