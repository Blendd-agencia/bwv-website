import {siteText} from './site-text.mjs'
const escape=value=>siteText(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function position(job){
  if(job.listing)return `<a class="btn" href="${escape(job.listing)}">View ${escape(job.title)} on Factorial ↗</a>`
  const original=job.blocks?.map(b=>Array.isArray(b)?'<ul>'+b.map(v=>'<li>'+escape(v)+'</li>').join('')+'</ul>':'<p>'+escape(b)+'</p>').join('')

  const meta=[['Location',job.location],['Contract',job.contract],['Schedule',job.schedule],['Salary range',job.salary]]
  const info=[['Main Responsibilities',job.responsibilities],['Profile We Are Looking For',job.profile],['What We Offer',job.offer]]
  const apply=job.url&&/^https:\/\//.test(job.url)?`<a class="btn" href="${escape(job.url)}">Apply now ↗</a>`:''
  return `<div class="job-shell"><aside class="job-meta"><div class="eyebrow rule-label">Open Position</div>
<h2 class="serif">${escape(job.title)}</h2><dl>${meta.filter(([,v])=>v).map(([k,v])=>'<dt>'+k+'</dt><dd>'+escape(v)+'</dd>').join('')}</dl></aside>
<div class="job-content">${original||info.filter(([,v])=>v?.length).map(([k,v])=>'<h2>'+k+'</h2><ul>'+v.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ul>').join('')}${apply}</div></div>`
}
export function renderJobs(jobs){
return jobs.length===0?`<div class="open-application">
  <div class="eyebrow rule-label">Open applications</div>
  <h2 class="serif h2">There are no open positions at the moment.</h2>
  <p class="lead">Interested in joining BWV? Send us your CV and tell us what kind of role you’re looking for.</p>
  <a class="btn" href="https://bwv.factorialhr.pt/apply">Send an open application ↗</a>
</div>`:
  jobs.length===1?position(jobs[0]):'<h2 class="serif h2">Open positions</h2>'+jobs.map(j=>`<details name="jobs"><summary>${escape(j.title)} <small>${escape([j.location,j.schedule].filter(Boolean).join(' · '))}</small></summary>${position(j)}</details>`).join('')
}
