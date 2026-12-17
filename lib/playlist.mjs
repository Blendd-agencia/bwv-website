import {siteText} from './site-text.mjs'
import {parse} from 'node-html-parser'
export const playlistId='PLbJ6PXRQNGvw'
const field=(node,name)=>node?.childNodes.find(n=>n.rawTagName===name)?.text.trim()
export function playlistVideos(xml){
  const feed=parse(xml).querySelector('feed')
  if(field(feed,'yt:playlistId')!==playlistId||!xml.includes('</feed>'))throw Error('Invalid playlist feed')
  const videos=new Map()
  for(const entry of feed.querySelectorAll('entry')){
    const id=field(entry,'yt:videoId')
    const title=siteText(field(entry,'title'))||'Life at BWV'
    if(!/^[a-zA-Z0-9_-]{11}$/.test(id||'')||!title)continue
    if(!videos.has(id))videos.set(id,{id,title})
  }
  if(!videos.size&&feed.querySelector('entry'))throw Error('Invalid playlist entries')
  return [...videos.values()]
}
