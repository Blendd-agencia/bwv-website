const active=Boolean(process.env.BWV_SUPABASE_URL&&process.env.BWV_SUPABASE_PUBLISHABLE_KEY)
const pages=['homepage','about-us','services','media','join-us','find-us','terms-and-conditions','privacy-policy','cookie-policy','news-reports','youth-irs-2025']
module.exports={
  outputFileTracingIncludes:{'/api/site/*':['./public/*.html'],'/api/cms':['./public/*.html']},
  async redirects(){return active?[]:['/news-reports/:path*','/news-reports.html','/youth-irs-2025.html'].map(source=>({source,destination:"/",permanent:false}))},
  async rewrites(){
    if(!active)return []
    return {beforeFiles:[
      ...pages.map(key=>({source:'/'+key+'.html',destination:'/api/site/'+key})),
      {source:'/news-reports',destination:'/api/site/news-reports'},
      {source:'/news-reports/:slug',destination:'/api/site/article-:slug'}
    ]}
  }
}
