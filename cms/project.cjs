// Public project coordinates only. Preview builds and local copies stay isolated.
const production=process.env.VERCEL_ENV==='production'
const url=process.env.BWV_SUPABASE_URL||(production?'https://lmnwhmrjxdflhrylolht.supabase.co':'')
const publishable=process.env.BWV_SUPABASE_PUBLISHABLE_KEY||(production?'sb_publishable_OB5FqEl9p0zBPpIpgZDVlQ_EXSD48Yx':'')
module.exports={url,publishable,enabled:Boolean(url&&publishable)}
