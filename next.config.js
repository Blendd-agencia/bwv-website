const {news}=require('./content/site.json')
module.exports={
  async redirects(){
    if(news)return []
    return ['/news-reports/:path*','/news-reports.html','/youth-irs-2025.html'].map(source=>({source,destination:'/',permanent:false}))
  }
}
