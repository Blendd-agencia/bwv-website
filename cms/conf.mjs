// Public project settings only. No service credentials in the application.
export const url=process.env.BWV_SUPABASE_URL||''
export const publishable=process.env.BWV_SUPABASE_PUBLISHABLE_KEY||''
export const enabled=Boolean(url&&publishable)
