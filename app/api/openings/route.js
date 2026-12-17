import {syncJobs} from '../../../lib/factorial.mjs'
import {renderJobs} from '../../../lib/jobs.mjs'
import site from '../../../content/site.json'

export const dynamic='force-dynamic'
export async function GET(){
  try{
    const jobs=await syncJobs(site.jobs)
    return Response.json({count:jobs.length,html:renderJobs(jobs)},{
      headers:{'Cache-Control':'public, max-age=0, s-maxage=300, must-revalidate'}
    })
  }catch{
    return Response.json({error:'Careers portal unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
