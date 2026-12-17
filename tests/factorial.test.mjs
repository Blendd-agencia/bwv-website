import test from 'node:test'
import assert from 'node:assert/strict'
import {listings,syncJobs,origin} from '../lib/factorial.mjs'
import {renderJobs} from '../lib/jobs.mjs'
const index=ids=>'<div id="jobs"><h2>Jobs</h2><a href="/apply">General</a>'+
  ids.map(id=>'<a href="/job_posting/'+id+'">Details</a>').join('')+'</div>'
const job=id=>'<h1>Test &lt;script&gt;</h1><div class="styledText"><p>Hello</p></div><a href="/apply/'+id+'">Apply</a>'

test('Open and closed jobs, duplicates and spontaneous applications',async()=>{
  assert.equal(listings(index([])).length,0)
  assert.equal(listings(index(['a','a','b'])).length,2)
  const jobs=await syncJobs([],async p=>p==='/'?index(['a','b']):job(p.split('/').pop()))
  assert.equal(jobs[1].url,origin+'/apply/b')
  const html=renderJobs(jobs)
  assert.equal(html.match(/<details/g).length,2)
  assert.ok(!html.includes('<script>'))
  assert.match(renderJobs([]),/no open positions/)
})
test('Changed text stops using a stale translation',async()=>{
  const read=async p=>p==='/'?index(['a']):job('a')
  const [original]=await syncJobs([],read)
  const translations=[{url:original.url,fingerprint:original.fingerprint,title:'English'}]
  assert.equal((await syncJobs(translations,read))[0].title,'English')
  const [changed]=await syncJobs(translations,async p=>(await read(p)).replace('Hello','New'))
  assert.deepEqual(changed.blocks,['New'])
})
test('Unverified forms and unavailable pages fail safely',async()=>{
  assert.throws(()=>listings('<html>Maintenance</html>'))
  await assert.rejects(syncJobs([],async()=>{throw Error('offline')}))
  const [entry]=await syncJobs([],async p=>p==='/'?index(['a']):job('a').replace('/apply/', 'https://other.invalid/apply/'))
  assert.equal(entry.url,undefined)
  assert.equal(entry.listing,origin+'/job_posting/a')
})

test('Only show open applications when there are no jobs',()=>{
  const link='href="https://bwv.factorialhr.pt/apply"'
  assert.ok(renderJobs([]).includes(link))
  const job={title:'Test',url:origin+'/apply/example'}
  for(const jobs of [[job],[job,job]])assert.ok(!renderJobs(jobs).includes(link))
})
