begin;
create or replace function public.cms_receive_lead(ticket uuid, form_kind text, origin_path text, source_channel text, fields jsonb, challenge text)
returns boolean language plpgsql security definer set search_path='' as $$
declare check_row site_content_private.form_checks; rid bigint; old_row site_content_private.leads; widget text; secret_value text; verdict jsonb;
begin
 if ticket is null or form_kind is null or form_kind not in ('contact','quote')
 or coalesce(origin_path,'') !~ '^/[a-z0-9/-]{0,239}$' or length(coalesce(source_channel,'')) not between 1 and 120 or source_channel ~ '[[:cntrl:]<>@?#&=]'
 or jsonb_typeof(fields) is distinct from 'object' or octet_length(fields::text)>24000
 or length(trim(coalesce(fields->>'name',''))) not between 1 and 160
 or coalesce(fields->>'phone','') !~ '^[+0-9 .()-]{7,30}$' or length(regexp_replace(fields->>'phone','[^0-9]','','g')) not between 7 and 15
 or (form_kind='contact' and length(trim(coalesce(fields->>'note','')))=0)
 or exists(select from jsonb_each(fields) f where jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>6500)
 or fields-array['name','phone','email','note','source','dates','travelers','interests','selected','considered','quizAnswers','matchAnswers','fitScores','contextSource','signedIn','privacyAccepted']<>'{}'::jsonb
 or (fields ? 'privacyAccepted' and (form_kind<>'contact' or fields->>'privacyAccepted' is distinct from 'yes'))
 then raise exception 'Invalid submission' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(45672,hashtext(ticket::text));
 select * into old_row from site_content_private.leads where id=ticket;
 if found then
   if old_row.payload<>fields or old_row.form<>form_kind then raise exception 'Submission conflict'; end if;
   return true;
 end if;
 -- A retry for a contact already received before this change keeps its original receipt.
 if form_kind='contact' and fields->>'privacyAccepted' is distinct from 'yes' then
   raise exception 'Privacy policy acceptance required' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(45673,hashtext(fields->>'phone'));
 if (select count(*) from site_content_private.leads where payload->>'phone'=fields->>'phone' and created_at>now()-interval '10 minutes')>=5
 then raise exception 'Please try later'; end if;
 select config->>'turnstile' into widget from site_content_private.integrations where slot=1;
 if coalesce(widget,'')<>'' then
   select decrypted_secret into secret_value from vault.decrypted_secrets where name='hashvil_turnstile_secret';
   if secret_value is null or coalesce(length(challenge),0) not between 1 and 2048 then raise exception 'Verification required'; end if;
   select * into check_row from site_content_private.form_checks where form_checks.ticket=cms_receive_lead.ticket;
   if not found or check_row.token_hash<>md5(challenge) or check_row.created_at<now()-interval '5 minutes' then
     select net.http_post(url:='https://challenges.cloudflare.com/turnstile/v0/siteverify',
       body:=jsonb_build_object('secret',secret_value,'response',challenge,'idempotency_key',gen_random_uuid()),timeout_milliseconds:=10000) into rid;
     insert into site_content_private.form_checks values(ticket,md5(challenge),rid,now()) on conflict on constraint form_checks_pkey do update
       set token_hash=excluded.token_hash,request_id=excluded.request_id,created_at=excluded.created_at;
     return false;
   end if;
   select case when status_code=200 then content::jsonb else '{}'::jsonb end into verdict from net._http_response where id=check_row.request_id;
   if not found then return false; end if;
   if verdict->>'success' is distinct from 'true' or verdict->>'action' is distinct from 'lead' then raise exception 'Verification failed'; end if;
   delete from site_content_private.form_checks where form_checks.ticket=cms_receive_lead.ticket;
 end if;
 insert into site_content_private.leads(id,form,origin_page,channel,payload) values(ticket,form_kind,origin_path,source_channel,fields);
 return true;
end; $$;
commit;
