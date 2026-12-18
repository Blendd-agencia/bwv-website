import {enabled} from '../../cms/conf.mjs'
export const dynamic='force-dynamic'
export function GET(){
 return new Response(`<!doctype html><html lang="pt-PT"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>BWV · Gestão do site</title><link rel="stylesheet" href="/admin-ui/editor.css">
<script type="module" src="/admin-ui/editor.js"></script></head>
<body data-configured="${enabled}"><div id="app"></div><div id="notice" role="status"></div><dialog id="modal"></dialog></body></html>`,{headers:{
  'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; script-src 'self' 'sha256-oM1t9jZOyGELOuqWqB22kg2XYEea9VoeGeBF2E0qLME=' 'sha256-w4z1q9gZrmZpnPp80SLdfdi+4GZOSX6ihGHLdOKokDA='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data:; frame-src 'self' https://www.google.com https://www.youtube-nocookie.com"
 }})
}
