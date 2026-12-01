begin;

create table site_content_private.form_actions (
  scope text primary key check(scope in ('home','contact','quote','page')),
  version integer not null default 1,
  destination text not null default '/thank-you'
    check(destination='' or (destination ~ '^/([a-z0-9-]+(/[a-z0-9-]+)*)?$' and destination !~ '^/(admin|profile|api|auth|pilot|design-guide|404)(/|$)')),
  notify boolean not null default false,
  recipients text[] not null default array['hashvilhaze@gmail.com'],
  sender_name text not null default 'השביל הזה',
  subject text not null default 'פנייה חדשה מהאתר השביל הזה',
  intro text not null default 'התקבלה פנייה חדשה באתר.',
  reply_to text not null default '',
  fields text[] not null default array['name','phone','email','note','form_page']
);
insert into site_content_private.form_actions(scope) values ('home'),('contact'),('page'),('quote');
update site_content_private.form_actions set subject='בקשה לתכנון טיול בנפאל',fields=fields || array['dates','travelers','selected','quizAnswers'] where scope='quote';
create table site_content_private.form_mail_connection (
  slot boolean primary key default true check(slot), sender text not null default '', version integer not null default 1
);
insert into site_content_private.form_mail_connection(slot) values(true);
create table site_content_private.form_mail (
  lead_id uuid primary key references site_content_private.leads(id) on delete cascade, scope text not null,
  envelope jsonb not null, state text not null default 'pending', attempts integer not null default 0,
  request_id bigint, attempted_at timestamptz, created_at timestamptz not null default now()
);
create index form_mail_pending on site_content_private.form_mail(state,attempted_at) where state in ('pending','queued');
revoke all on site_content_private.form_actions,site_content_private.form_mail,site_content_private.form_mail_connection from public,anon,authenticated;

create function site_content_private.mail_address(address text) returns boolean language sql immutable set search_path='' as $$
  select coalesce(length(address) between 3 and 254 and address ~ '^[^[:space:]@,;<>"]+@[^[:space:]@,;<>"]+[.][^[:space:]@,;<>".]+$' and address !~ '[[:cntrl:]]', false)
$$;
create function site_content_private.require_lead_email() returns trigger language plpgsql set search_path='' as $$
begin
 if not site_content_private.mail_address(new.payload->>'email') then raise exception 'A valid email is required' using errcode='22023'; end if;
 return new;
end $$;
create trigger require_email before insert on site_content_private.leads for each row execute function site_content_private.require_lead_email();

create function site_content_private.action_scope(kind text, page text) returns text language sql immutable set search_path='' as $$
 select case when kind='quote' then 'quote' when page='/' then 'home' when page='/contact' then 'contact' else 'page' end
$$;
create function public.cms_form_receipt(ticket uuid, form_kind text, origin_path text, source_channel text, fields jsonb, challenge text, attribution jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare dest text;
begin
 if not public.cms_submit_lead(ticket,form_kind,origin_path,source_channel,fields,challenge,attribution) then return 'false'::jsonb; end if;
 select a.destination into strict dest from site_content_private.form_actions a join site_content_private.leads l on
   a.scope=site_content_private.action_scope(l.form,l.attribution->>'form_page') where l.id=ticket;
 return jsonb_build_object('redirect',dest);
end $$;

create function public.cms_form_actions(section text default null, expected integer default null, config jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare sid uuid; addr text; recips text[]; chosen text[];
begin
 if public.cms_access()->>'role' is distinct from 'admin' then raise exception 'Access denied' using errcode='42501'; end if;
 if config is not null then
   if jsonb_typeof(config)<>'object' or octet_length(config::text)>6500 then raise exception 'Invalid settings' using errcode='22023'; end if;
   if section='connection' then
     if not site_content_private.mail_address(config->>'sender') or (config ? 'key' and (length(config->>'key') not between 8 and 250 or config->>'key' !~ '^re_[A-Za-z0-9_-]+$')) then raise exception 'Invalid mail connection' using errcode='22023'; end if;
     update site_content_private.form_mail_connection set sender=config->>'sender',version=version+1 where slot and version=expected;
     if not found then raise exception 'Settings changed' using errcode='40001'; end if;
     if config ? 'key' then
       select id into sid from vault.secrets where name='hashvil_resend_api_key';
       if sid is null then perform vault.create_secret(config->>'key','hashvil_resend_api_key'); else perform vault.update_secret(sid,config->>'key'); end if;
     end if;
   else
     select array(select jsonb_array_elements_text(config->'recipients')),array(select jsonb_array_elements_text(config->'fields')) into recips,chosen;
     if cardinality(recips) not between 1 and 10 or exists(select from unnest(recips) x where not site_content_private.mail_address(x))
       or length(config->>'sender_name') not between 1 and 100 or (config->>'sender_name') ~ '[<>[:cntrl:]"]'
       or length(config->>'subject') not between 1 and 180 or (config->>'subject') ~ '[[:cntrl:]]'
       or length(config->>'intro')>1500 or (config->>'reply_to' <> '' and not site_content_private.mail_address(config->>'reply_to'))
       or cardinality(chosen) not between 1 and 16 or not chosen <@ array['name','phone','email','note','dates','travelers','selected','considered','quizAnswers','interests','contextSource','form_page','origin_page','channel','privacyAccepted']
     then raise exception 'Invalid mail settings' using errcode='22023'; end if;
     if (config->>'notify')::boolean and (not exists(select from vault.secrets where name='hashvil_resend_api_key') or not exists(select from site_content_private.form_mail_connection where sender<>'')) then raise exception 'Connect email first' using errcode='22023'; end if;
     update site_content_private.form_actions set destination=config->>'destination',notify=(config->>'notify')::boolean,recipients=recips,
       sender_name=config->>'sender_name',subject=config->>'subject',intro=config->>'intro',reply_to=config->>'reply_to',fields=chosen,version=version+1 where scope=section and version=expected;
     if not found then raise exception 'Settings changed' using errcode='40001'; end if;
   end if;
   insert into site_content_private.change_log(actor,action,target,detail) values(site_content_private.google_email(),'form_actions',section,'');
 end if;
 return jsonb_build_object('forms',(select jsonb_agg(to_jsonb(a) order by scope) from site_content_private.form_actions a),
   'connection',(select jsonb_build_object('sender',sender,'version',version,'hasKey',exists(select from vault.secrets where name='hashvil_resend_api_key')) from site_content_private.form_mail_connection where slot),
   'delivery',(select coalesce(jsonb_object_agg(scope,stats),'{}') from (select scope,jsonb_build_object('waiting',count(*) filter(where state in ('queued','pending')),'accepted',count(*) filter(where state='accepted'),'failed',count(*) filter(where state='failed')) stats from site_content_private.form_mail where created_at>now()-interval '30 days' group by scope) s));
end $$;

-- Capture the approved recipient, content and attribution together, after the submission transaction finishes.
create function site_content_private.prepare_form_mail() returns trigger language plpgsql security definer set search_path='' as $$
declare l site_content_private.leads; a site_content_private.form_actions; sender_address text; body text; key text; val text;
 labels jsonb := '{"name":"שם","phone":"טלפון","email":"מייל","note":"הודעה ופרטים נוספים","dates":"מועד הטיול","travelers":"מספר מטיילים","selected":"מסלולים שנבחרו","considered":"מסלולים שנשקלו","quizAnswers":"תשובות לשאלון","interests":"תחומי עניין","contextSource":"מקור הבחירה","form_page":"עמוד הטופס","origin_page":"עמוד ההגעה","channel":"ערוץ הגעה","privacyAccepted":"אישור מדיניות פרטיות"}';
begin
 select * into l from site_content_private.leads where id=new.id;
 if not found then return null; end if;
 select * into strict a from site_content_private.form_actions where scope=site_content_private.action_scope(l.form,l.attribution->>'form_page');
 if not a.notify then return null; end if;
 select sender into sender_address from site_content_private.form_mail_connection where slot;
 body:=a.intro;
 foreach key in array a.fields loop
   val:=case key when 'form_page' then l.attribution->>'form_page' when 'origin_page' then l.origin_page when 'channel' then l.channel when 'privacyAccepted' then case when l.payload->>'privacyAccepted'='yes' then 'כן' end else l.payload->>key end;
   if coalesce(val,'')<>'' then body:=concat_ws(E'\n\n',nullif(body,''),(labels->>key)||': '||val); end if;
 end loop;
 insert into site_content_private.form_mail(lead_id,scope,envelope) values(l.id,a.scope,jsonb_build_object(
   'from',a.sender_name||' <'||sender_address||'>','to',to_jsonb(a.recipients),'subject',a.subject,
   'text',coalesce(nullif(body,''),a.subject),'reply_to',coalesce(nullif(a.reply_to,''),l.payload->>'email')));
 return null;
end $$;
create constraint trigger prepare_form_mail after insert on site_content_private.leads deferrable initially deferred for each row execute function site_content_private.prepare_form_mail();

create function site_content_private.deliver_form_mail() returns void language plpgsql security definer set search_path='' as $$
declare secret_value text; job site_content_private.form_mail; rid bigint;
begin
 if not pg_try_advisory_xact_lock(56712941) then return; end if;
 update site_content_private.form_mail m set state=case when r.status_code between 200 and 299 then 'accepted'
   when m.attempts>=5 or (r.status_code between 400 and 499 and r.status_code not in (408,429)) then 'failed' else 'pending' end
 from net._http_response r where m.state='queued' and r.id=m.request_id;
 update site_content_private.form_mail set state=case when attempts>=5 then 'failed' else 'pending' end where state='queued' and attempted_at<now()-interval '5 minutes';
 update site_content_private.form_mail set state='failed' where state='pending' and attempts>0 and created_at<now()-interval '23 hours';
 if not exists(select from site_content_private.form_mail where state='pending') then return; end if;
 select decrypted_secret into secret_value from vault.decrypted_secrets where name='hashvil_resend_api_key';
 if secret_value is null then return; end if;
 for job in select * from site_content_private.form_mail where state='pending' and (attempted_at is null or attempted_at < now()-interval '1 minute'*greatest(1,attempts*attempts))
   order by created_at limit 10 for update skip locked loop
   select net.http_post(url:='https://api.resend.com/emails',body:=job.envelope,
     headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||secret_value,'Idempotency-Key','lead/'||job.lead_id),timeout_milliseconds:=10000) into rid;
   update site_content_private.form_mail set state='queued',attempts=attempts+1,attempted_at=now(),request_id=rid where lead_id=job.lead_id;
 end loop;
end $$;
select cron.schedule('hashvil-form-email','* * * * *','select site_content_private.deliver_form_mail()');
revoke all on function site_content_private.prepare_form_mail(),site_content_private.deliver_form_mail(),site_content_private.require_lead_email(),site_content_private.mail_address(text),site_content_private.action_scope(text,text),public.cms_form_receipt(uuid,text,text,text,jsonb,text,jsonb),public.cms_form_actions(text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.cms_form_receipt(uuid,text,text,text,jsonb,text,jsonb) to anon,authenticated;
grant execute on function public.cms_form_actions(text,integer,jsonb) to authenticated;

with revised as (
 update site_content_private.library_items set draft=replace(replace(draft::text,'שם וטלפון. אפשר להוסיף כתובת דוא״ל.','שם, טלפון ומייל.'),'Make משמש להעברת פניות לצוות המטפל.','Make משמש להעברת פניות לצוות המטפל. כאשר מופעלות התראות במייל, הפרטים שנבחרו להתראה נשלחים לצוות באמצעות Resend.')::jsonb,
 published=replace(replace(published::text,'שם וטלפון. אפשר להוסיף כתובת דוא״ל.','שם, טלפון ומייל.'),'Make משמש להעברת פניות לצוות המטפל.','Make משמש להעברת פניות לצוות המטפל. כאשר מופעלות התראות במייל, הפרטים שנבחרו להתראה נשלחים לצוות באמצעות Resend.')::jsonb,
 revision=revision+1,published_revision=revision+1,updated_at=now()
 where source_path='/privacy' and draft=published and revision=published_revision and not trashed and published::text like '%אפשר להוסיף כתובת דוא״ל.%'
 returning id,revision,published
)
insert into site_content_private.library_versions(item,revision,action,doc) select id,revision,'publish',published from revised;
commit;
