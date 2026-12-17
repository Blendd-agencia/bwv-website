import {playlistVideos,playlistId} from '../../../lib/playlist.mjs'
export const dynamic='force-dynamic'
export async function GET(){
  try{
    const response=await fetch('https://www.youtube.com/feeds/videos.xml?playlist_id='+playlistId,{
      signal:AbortSignal.timeout(7000),cache:'no-store'
    })
    if(!response.ok)throw Error('Playlist unavailable')
    return Response.json(playlistVideos(await response.text()),{
      headers:{'Cache-Control':'public, max-age=0, s-maxage=600, stale-while-revalidate=60'}
    })
  }catch{
    return Response.json({error:'Playlist unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
