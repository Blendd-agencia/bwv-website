import test from 'node:test'
import assert from 'node:assert/strict'
import {playlistId,playlistVideos} from '../lib/playlist.mjs'
const feed=body=>'<feed><yt:playlistId>'+playlistId+'</yt:playlistId>'+body+'</feed>'
const entry=id=>'<entry><yt:videoId>'+id+'</yt:videoId><title>BWV &amp; Team</title></entry>'
test('Read unique videos in playlist feed order',()=>{
  const a='X0t_8TjWJKI',b='4yY5IIpEqTk'
  const result=playlistVideos(feed(entry(a)+entry(b)+entry(a)+entry('invalid')))
  assert.deepEqual(result.map(v=>v.id),[a,b])
  assert.equal(result[0].title,'BWV & Team')
})
test('Distinguish empty feeds from failed responses',()=>{
  assert.deepEqual(playlistVideos(feed('')),[])
  assert.throws(()=>playlistVideos('<html>Unavailable</html>'))
  assert.throws(()=>playlistVideos(feed(entry('invalid'))))
})
test('Playlist display titles omit emoji and preserve accents and dates',()=>{
  const text='\u{1F389} Formação \u{1F1F5}\u{1F1F9} BWV 2026 \u{1F469}\u{1F3FD}\u200D\u{1F4BC} \u2728'
  const [v]=playlistVideos(feed(entry('X0t_8TjWJKI').replace('BWV &amp; Team',text)))
  assert.equal(v.title,'Formação BWV 2026')
})
