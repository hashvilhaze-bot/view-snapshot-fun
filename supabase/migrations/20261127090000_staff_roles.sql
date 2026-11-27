begin;

create table if not exists site_content_private.team_members (
  email text primary key check (email = lower(trim(email))),
  role text not null check (role in ('admin','site_editor','content_editor')),
  content_types text[] not null default '{}',
  crm boolean not null default false,
  state text not null check (state in ('active','invited','disabled')),
  user_id uuid unique references auth.users(id) on delete cascade,
  invite_hash bytea,
  expires_at timestamptz,
  version integer not null default 1,
  check ((state = 'invited') = (invite_hash is not null)),
  check ((state = 'invited') = (expires_at is not null))
);
revoke all on site_content_private.team_members from public,anon,authenticated;

-- Bootstrap only the three agreed private roster entries, never future CRM staff.
insert into site_content_private.team_members(email,role,crm,state)
select email,'admin',true,'active' from site_content_private.crm_staff
where encode(sha256(convert_to(email,'UTF8')),'hex') in (
  'd167d9fc4785f0d5090ee8eb32fa6c48c2bce122e4d9d83df2d547f73b2089fd',
  '3a61242446151a0b7f5cf31fad50f11b5b2519309f4ba714ac12c885ca98d377',
  '685136e52bb8a2620f4d23e98a8956c1904a499f5e4b10ae57264d6ebf61e0b6'
) on conflict do nothing;
-- Preserve the pre-migration permissions of any independently allowlisted editors.
insert into site_content_private.team_members(email,role,state)
select email,'site_editor','active' from site_content_private.editor_emails on conflict do nothing;

create or replace function site_content_private.google_email() returns text
language sql stable security definer set search_path='' as $$
 select lower(u.email) from auth.users u
 where u.id=auth.uid() and u.email_confirmed_at is not null and exists (
   select from auth.identities i where i.user_id=u.id and i.provider='google'
   and i.identity_data->>'email_verified'='true' and lower(i.identity_data->>'email')=lower(u.email)
 );
$$;
create or replace function public.cms_access() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',m.role,'types',m.content_types,'crm',m.crm)
 from site_content_private.team_members m
 where m.email=site_content_private.google_email() and m.state='active'
 and (m.user_id is null or m.user_id=auth.uid());
$$;
create or replace function public.can_edit_treks() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(a->>'role' in ('admin','site_editor') or (a->'types') ? 'trek',false)
 from (select public.cms_access() a) permissions;
$$;
drop policy if exists "Editors can read revision history" on public.trek_revisions;
create policy "Editors can read revision history" on public.trek_revisions for select to authenticated
using (case when slug='home' then (select public.cms_access())->>'role' in ('admin','site_editor')
       else (select public.can_edit_treks()) end);

-- Keep the established validation, conflict handling, delivery and publication code private.
do $$ begin
 if to_regprocedure('site_content_private.write_site_revision(text,integer,jsonb,boolean)') is null then
   alter function public.write_site_revision(text,integer,jsonb,boolean) set schema site_content_private;
   alter function public.cms_read(text,jsonb) set schema site_content_private;
   alter function public.cms_edit(text,text,integer,jsonb) set schema site_content_private;
 end if;
end $$;
create or replace function site_content_private.require_staff() returns text
language plpgsql stable security definer set search_path='' as $$
begin
 if public.cms_access() is null then raise exception 'Access denied' using errcode='42501'; end if;
 return site_content_private.google_email();
end; $$;

create or replace function public.write_site_revision(page_key text,expected_revision integer,page_content jsonb,publish_now boolean)
returns integer language plpgsql security definer set search_path='' as $$
begin
 if page_key='home' and coalesce(public.cms_access()->>'role','') not in ('admin','site_editor')
 then raise exception 'Access denied' using errcode='42501'; end if;
 return site_content_private.write_site_revision(page_key,expected_revision,page_content,publish_now);
end; $$;

create or replace function public.cms_read(section text,opts jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare a jsonb:=public.cms_access(); site_role boolean:=a->>'role' in ('admin','site_editor');
  staff_list jsonb; result jsonb;
begin
 if not coalesce(case
   when section in ('staff','leads','reports','overview') then (a->>'crm')::boolean
   when section in ('history','settings','users','actors') then a->>'role'='admin'
   when section in ('analytics','calendar','seo') then site_role
   else false end,false) then raise exception 'Access denied' using errcode='42501'; end if;

 if section='users' then
   select coalesce(jsonb_agg(jsonb_build_object('email',email,'role',role,'types',content_types,
     'crm',crm,'state',state,'expires',expires_at,'version',version) order by email),'[]') into result
   from site_content_private.team_members;
   return result;
 elsif section='actors' then
   select coalesce(jsonb_agg(email order by email),'[]') into result from site_content_private.team_members;
   return result;
 elsif section='analytics' then
   select jsonb_strip_nulls(jsonb_build_object('googleClient',config->'googleClient','property',config->'property',
     'searchProperty',config->'searchProperty')) into result from site_content_private.integrations where slot=1;
   return coalesce(result,'{}');
 elsif section in ('leads','staff') then
   select coalesce(jsonb_agg(email order by email),'[]') into staff_list from site_content_private.team_members
   where crm and state='active';
   if section='staff' then return staff_list; end if;
   return jsonb_set(site_content_private.cms_read(section,opts),'{staff}',staff_list);
 end if;
 return site_content_private.cms_read(section,opts);
end; $$;

create or replace function public.cms_edit(action_name text,target_key text,expected integer,value jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare a jsonb:=public.cms_access(); assignee text:=nullif(value->>'assignee','');
begin
 if not coalesce(case
   when action_name in ('lead','retry') then (a->>'crm')::boolean
   when action_name in ('seo','calendar') then a->>'role' in ('admin','site_editor')
   when action_name='settings' then a->>'role'='admin'
   else false end,false) then raise exception 'Access denied' using errcode='42501'; end if;
 if action_name='lead' and assignee is not null
 and not exists(select from site_content_private.team_members where email=assignee and crm and state='active')
 and not exists(select from site_content_private.leads where id=target_key::uuid and leads.assignee=value->>'assignee')
 then raise exception 'Inactive assignee' using errcode='22023'; end if;
 perform site_content_private.cms_edit(action_name,target_key,expected,value);
end; $$;

create or replace function public.cms_team_change(operation text,member_email text,expected integer,permissions jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare addr text:=lower(trim(member_email)); actor text;
  old site_content_private.team_members; chosen_role text:=permissions->>'role';
  chosen_types text[]:='{}'; chosen_crm boolean; new_token text; until_time timestamptz;
begin
 perform pg_advisory_xact_lock(31908,1);
 if public.cms_access()->>'role' is distinct from 'admin' then raise exception 'Access denied' using errcode='42501'; end if;
 actor:=site_content_private.google_email();
 if addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 or operation is null or operation not in ('invite','update','disable','renew')
 then raise exception 'Invalid request' using errcode='22023'; end if;
 if addr=actor then raise exception 'Self change' using errcode='42501'; end if;
 select * into old from site_content_private.team_members where email=addr for update;
 if expected is distinct from coalesce(old.version,0) then raise exception 'Conflict' using errcode='40001'; end if;

 if operation in ('invite','update') then
   if jsonb_typeof(permissions) is distinct from 'object'
   or octet_length(permissions::text)>1024 or permissions-array['role','types','crm']<>'{}'::jsonb
   or chosen_role is null or chosen_role not in ('admin','site_editor','content_editor')
   or jsonb_typeof(permissions->'types') is distinct from 'array'
   or jsonb_typeof(permissions->'crm') is distinct from 'boolean'
   then raise exception 'Invalid permissions' using errcode='22023'; end if;
   if jsonb_array_length(permissions->'types')>4 then raise exception 'Invalid content types' using errcode='22023'; end if;
   if chosen_role='content_editor' then
     select coalesce(array_agg(distinct t order by t),'{}') into chosen_types from jsonb_array_elements_text(permissions->'types') t;
     if cardinality(chosen_types)=0 or array_position(chosen_types,null) is not null or
       not (chosen_types <@ array['trek','article','experience','destination'])
     then raise exception 'Invalid content types' using errcode='22023'; end if;
   end if;
   chosen_crm:=chosen_role='admin' or (chosen_role='site_editor' and (permissions->>'crm')::boolean);
 end if;
 if operation='invite' and (old.email is null or old.state='disabled') then
   insert into site_content_private.team_members(email,role,content_types,crm,state)
   values(addr,chosen_role,chosen_types,chosen_crm,'disabled')
   on conflict(email) do update set role=excluded.role,content_types=excluded.content_types,crm=excluded.crm;
 elsif operation='update' and old.state='active' then
   update site_content_private.team_members set role=chosen_role,content_types=chosen_types,
   crm=chosen_crm,version=version+1 where email=addr;
   if chosen_crm then insert into site_content_private.crm_staff values(addr) on conflict do nothing; end if;
 elsif operation='disable' and old.state in ('invited','active') then
   update site_content_private.team_members set state='disabled',invite_hash=null,expires_at=null,version=version+1 where email=addr;
 elsif operation='renew' and old.state='invited' then
   null;
 else raise exception 'Invalid state' using errcode='22023'; end if;

 if operation in ('invite','renew') then
   new_token:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
   until_time:=clock_timestamp()+interval '7 days';
   update site_content_private.team_members set state='invited',invite_hash=sha256(convert_to(new_token,'UTF8')),
     expires_at=until_time,version=coalesce(old.version,0)+1 where email=addr;
 end if;
 insert into site_content_private.change_log(actor,action,target,detail)
 values(actor,'team_'||operation,addr,case when operation in ('invite','update') then
   concat_ws(' · ',case chosen_role when 'admin' then 'ניהול מלא' when 'site_editor' then 'עריכת אתר' else 'עריכת תוכן' end,
     (select string_agg(case t when 'trek' then 'טרקים' when 'article' then 'מאמרים'
       when 'experience' then 'חוויות' when 'destination' then 'יעדים' end, ', ' order by t) from unnest(chosen_types) t),
     case when chosen_crm then 'גישה לפניות' else 'ללא גישה לפניות' end) else '' end);
 return jsonb_strip_nulls(jsonb_build_object('token',new_token,'expires',until_time));
end; $$;

create or replace function public.cms_team_accept(invite_token text) returns void
language plpgsql security definer set search_path='' as $$
declare actor text:=site_content_private.google_email(); grant_crm boolean;
begin
 if actor is null or invite_token is null or invite_token !~ '^[0-9a-f]{64}$' then
   raise exception 'Invalid invitation' using errcode='42501'; end if;
 update site_content_private.team_members set state='active',user_id=auth.uid(),invite_hash=null,expires_at=null,version=version+1
 where email=actor and state='invited' and expires_at>clock_timestamp()
 and (user_id is null or user_id=auth.uid()) and invite_hash=sha256(convert_to(invite_token,'UTF8'))
 returning crm into grant_crm;
 if not found then raise exception 'Invalid invitation' using errcode='42501'; end if;
 if grant_crm then insert into site_content_private.crm_staff values(actor) on conflict do nothing; end if;
 insert into site_content_private.change_log(actor,action,target) values(actor,'team_accept',actor);
end; $$;

revoke all on all functions in schema site_content_private from public,anon,authenticated;
revoke all on function public.cms_access(), public.can_edit_treks(), public.cms_read(text,jsonb),
 public.cms_edit(text,text,integer,jsonb),public.write_site_revision(text,integer,jsonb,boolean),
 public.cms_team_change(text,text,integer,jsonb),public.cms_team_accept(text) from public,anon,authenticated;
grant execute on function public.cms_access(), public.can_edit_treks(), public.cms_read(text,jsonb),
 public.cms_edit(text,text,integer,jsonb),public.write_site_revision(text,integer,jsonb,boolean),
 public.cms_team_change(text,text,integer,jsonb),public.cms_team_accept(text) to authenticated;
notify pgrst,'reload schema';
commit;
