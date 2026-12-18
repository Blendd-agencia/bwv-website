-- Isolated BWV project, execute as owner. Membership is provisioned out of band.
create schema if not exists bwv;
revoke all on schema bwv from public, anon, authenticated;
create table if not exists bwv.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check(role in ('admin','editor')),
  enabled boolean not null default true
);
create table if not exists bwv.content(
  key text primary key, version integer not null, data jsonb not null,
  author uuid, changed timestamptz not null default now()
);
create table if not exists bwv.history(
  key text, version integer, data jsonb, author uuid, changed timestamptz, primary key(key,version)
);
alter table bwv.members enable row level security;
alter table bwv.content enable row level security;
alter table bwv.history enable row level security;
revoke all on all tables in schema bwv from public,anon,authenticated;
create or replace function public.bwv_role() returns text
language sql stable security definer set search_path='' as $$
 select role from bwv.members m where m.user_id=auth.uid() and m.enabled
 and exists(select from auth.sessions s where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=m.user_id and s.created_at>now()-interval '8 hours')
$$;
create or replace function bwv.allowed() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2' and public.bwv_role() is not null,false)
$$;
create or replace function public.bwv_public() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(key,case when key in ('posts','albums','clients','testimonials','highlights')
 then coalesce((select jsonb_agg(x order by i) from jsonb_array_elements(data) with ordinality a(x,i) where x->'published'='true'::jsonb),'[]'::jsonb)
 else data end),'{}'::jsonb) from bwv.content
 where key not in ('posts','news-reports') or exists(select from bwv.content where key='news' and data='true'::jsonb)
$$;
create or replace function public.bwv_workspace() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not bwv.allowed() then raise insufficient_privilege; end if;
 return jsonb_build_object('role',public.bwv_role(),'records',coalesce((select jsonb_object_agg(key,to_jsonb(c)-'author') from bwv.content c),'{}'::jsonb));
end$$;
create or replace function public.bwv_save(k text,expected integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare oldrow bwv.content;
begin
 if not bwv.allowed() or (k='news' and public.bwv_role()<>'admin') then raise insufficient_privilege; end if;
 if k not in ('homepage','about-us','services','media','join-us','find-us','terms-and-conditions','privacy-policy','cookie-policy','news-reports','albums','clients','highlights','posts','testimonials','news')
 or length(payload::text)>900000 or expected is null then raise invalid_parameter_value;end if;
 if (k='news' and jsonb_typeof(payload)<>'boolean') or (k in ('albums','clients','highlights','posts','testimonials') and jsonb_typeof(payload)<>'array') then raise invalid_parameter_value;end if;
 if k in ('albums','clients','highlights','posts','testimonials') then
  if jsonb_array_length(payload)>400 or exists(select from jsonb_array_elements(payload) x where jsonb_typeof(x)<>'object' or jsonb_typeof(x->'published') is distinct from 'boolean') then raise invalid_parameter_value;end if;
 elsif k<>'news' then
  if jsonb_typeof(payload)<>'object' then raise invalid_parameter_value;end if;
  if exists(select from jsonb_each(payload) e where e.key !~ '^[a-f0-9]{14}-[0-9]+$' or jsonb_typeof(e.value)<>'string') then raise invalid_parameter_value;end if;
 end if;
 perform pg_advisory_xact_lock(hashtext(k));
 select * into oldrow from bwv.content where key=k;
 if coalesce(oldrow.version,0)<>expected then raise serialization_failure; end if;
 if oldrow.version is not null then
  insert into bwv.history select oldrow.*;
  delete from bwv.history where key=k and version<=expected-30;
 end if;
 insert into bwv.content(key,version,data,author) values(k,expected+1,payload,auth.uid())
 on conflict(key) do update set data=excluded.data,version=excluded.version,author=excluded.author,changed=now();
 return expected+1;
end$$;
create or replace function public.bwv_previous(k text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not bwv.allowed() then raise insufficient_privilege;end if;
 return coalesce((select jsonb_agg(to_jsonb(h)-'author' order by version desc) from bwv.history h where key=k),'[]'::jsonb);
end$$;
revoke all on function public.bwv_role(),public.bwv_workspace(),public.bwv_save(text,integer,jsonb),public.bwv_previous(text),public.bwv_public() from public,anon,authenticated;
grant execute on function public.bwv_public() to anon,authenticated;
grant execute on function public.bwv_role(),public.bwv_workspace(),public.bwv_save(text,integer,jsonb),public.bwv_previous(text) to authenticated;
-- Files: publicly readable editorial images. Only verified BWV staff can add files.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('bwv-images','bwv-images',true,4194304,array['image/webp'])
on conflict(id) do nothing;
grant usage on schema bwv to authenticated;
grant execute on function bwv.allowed() to authenticated;
drop policy if exists bwv_images_insert on storage.objects;
create policy bwv_images_insert on storage.objects for insert to authenticated with check(
 bucket_id='bwv-images' and bwv.allowed() and name ~ '^[0-9a-f-]{36}\.webp$'
);
