begin;
-- This snapshot matches src/lib/phone-number-lengths.json (libphonenumber-js 1.13.18).
create or replace function site_content_private.valid_lead_phone(phone text) returns boolean
language plpgsql immutable strict set search_path='' as $$
declare
  value text := trim(translate(phone,chr(160)||chr(8239),'  '));
  compact text;
  plans constant jsonb := '{"1":[7,10],"7":[10,14],"20":[8,9,10],"27":[5,6,7,8,9,10],"30":[10,11,12],"31":[5,6,7,8,9,10,11],"32":[8,9],"33":[9],"34":[9],"36":[8,9],"39":[6,7,8,9,10,11,12],"40":[6,9],"41":[9,12],"43":[4,5,6,7,8,9,10,11,12,13],"44":[7,9,10],"45":[8],"46":[6,7,8,9,10,12],"47":[5,8],"48":[6,7,8,9,10],"49":[4,5,6,7,8,9,10,11,12,13,14,15],"51":[8,9],"52":[10],"53":[6,7,8,10],"54":[10,11],"55":[8,9,10,11],"56":[9,10,11],"57":[8,10,11],"58":[10],"60":[8,9,10],"61":[5,6,7,8,9,10,12],"62":[7,8,9,10,11,12,13,14,15,16,17],"63":[6,8,9,10,11,12,13],"64":[5,6,7,8,9,10,11,12,13,14],"65":[8,10,11],"66":[8,9,10,13],"81":[8,9,10,11,12,13,14,15,16,17],"82":[5,6,8,9,10,11,12,13,14],"84":[7,8,9,10],"86":[7,8,9,10,11,12],"90":[7,10,12,13],"91":[8,9,10,11,12,13],"92":[8,9,10,11,12],"93":[9],"94":[9],"95":[6,7,8,9,10],"98":[4,5,6,7,10],"211":[9],"212":[9],"213":[8,9],"216":[8],"218":[9],"220":[7,9],"221":[9],"222":[8],"223":[8],"224":[8,9],"225":[10],"226":[8],"227":[8],"228":[8],"229":[10],"230":[7,8,10],"231":[7,8,9],"232":[8],"233":[8,9],"234":[10,11,12,13,14],"235":[8],"236":[8],"237":[8,9],"238":[7],"239":[7],"240":[9],"241":[7,8],"242":[9],"243":[7,8,9,10],"244":[9],"245":[7,9],"246":[7],"247":[5,6],"248":[7],"249":[9],"250":[8,9],"251":[9],"252":[6,7,8,9],"253":[8],"254":[7,8,9,10],"255":[9],"256":[9],"257":[8],"258":[8,9],"260":[9],"261":[9],"262":[9],"263":[7,9,10],"264":[8,9],"265":[7,9],"266":[8],"267":[7,8,10],"268":[8,9],"269":[7],"290":[4,5],"291":[7],"297":[7],"298":[6],"299":[6],"350":[8],"351":[9],"352":[4,5,6,7,8,9,10,11],"353":[7,8,9,10],"354":[7,9],"355":[6,7,8,9],"356":[8],"357":[8],"358":[5,6,7,8,9,10,11,12],"359":[6,7,8,9,12],"370":[8],"371":[8],"372":[7,8,10],"373":[8],"374":[8],"375":[6,7,8,9,10,11],"376":[6,8,9],"377":[8,9],"378":[8,10],"380":[9,10],"381":[6,7,8,9,10,11,12],"382":[8,9],"383":[8,9,10,11,12],"385":[7,8,9],"386":[5,6,7,8],"387":[8,9],"389":[8],"420":[9,10,11,12],"421":[6,7,9],"423":[7,9],"500":[5],"501":[7,11],"502":[8,11],"503":[7,8,11],"504":[8,11],"505":[8],"506":[8,10],"507":[7,8,10,11],"508":[6,9],"509":[8],"590":[9],"591":[8,9],"592":[7],"593":[8,9,10,11],"594":[9],"595":[6,7,8,9,10,11],"596":[9],"597":[6,7],"598":[4,5,6,7,8,9,10,11,12,13],"599":[7,8],"670":[7,8],"672":[6],"673":[7],"674":[7],"675":[7,8],"676":[5,7],"677":[5,7],"678":[5,7],"679":[7,11],"680":[7],"681":[6,9],"682":[5],"683":[4,7],"685":[5,6,7,10],"686":[5,8],"687":[6],"688":[5,6,7],"689":[6,8,9],"690":[4,5,6,7],"691":[7],"692":[7],"800":[8],"808":[8],"850":[8,10],"852":[5,6,7,8,9,11],"853":[7,8],"855":[8,9,10],"856":[8,9,10],"870":[9,12],"878":[12],"880":[6,7,8,9,10],"881":[9,10],"882":[7,8,9,10,11,12],"883":[8,9,10,11,12],"886":[7,8,9,10,11],"888":[11],"960":[7,10],"961":[7,8],"962":[8,9],"963":[8,9],"964":[8,9,10],"965":[7,8],"966":[9,10],"967":[7,8,9],"968":[7,8,9],"970":[8,9,10],"971":[5,6,7,8,9,10,11,12],"972":[7,8,9,10,11,12],"973":[8],"974":[7,8,9,11],"975":[7,8],"976":[8,9,10],"977":[8,10,11],"979":[9],"992":[9],"993":[8],"994":[9],"995":[9],"996":[9,10],"998":[9]}'::jsonb;
  allowed jsonb;
  prefix_size integer;
begin
  if length(value)>30 or value !~ '^[+]?[0-9(][0-9(). -]*[0-9)]$'
    or regexp_replace(value,'[(][0-9]+[)]','','g') ~ '[()]' then return false; end if;
  compact := translate(value,'(). -','');
  if left(compact,1)='0' and left(compact,2)<>'00' then
    return substr(compact,2) ~ '^([23489][0-9]{7}|[57][0-9]{8})$';
  end if;
  if compact !~ '^([+]|00|972)' then return false; end if;
  compact := regexp_replace(compact,'^([+]|00)','');
  if left(compact,3)='972' then return substr(compact,4) ~ '^([23489][0-9]{7}|[57][0-9]{8})$'; end if;
  if left(compact,1)='1' then return compact ~ '^1[2-9][0-9]{2}[2-9][0-9]{6}$'; end if;
  if length(compact)>15 then return false; end if;
  for prefix_size in 1..3 loop
    allowed := plans->left(compact,prefix_size);
    if allowed is not null then return allowed @> to_jsonb(length(compact)-prefix_size); end if;
  end loop;
  return false;
end $$;
revoke all on function site_content_private.valid_lead_phone(text) from public,anon,authenticated;

create or replace function public.cms_receive_lead(ticket uuid, form_kind text, origin_path text, source_channel text, fields jsonb, challenge text)
returns boolean language plpgsql security definer set search_path='' as $$
declare check_row site_content_private.form_checks; rid bigint; old_row site_content_private.leads; widget text; secret_value text; verdict jsonb;
begin
 if ticket is null or form_kind is null or form_kind not in ('contact','quote')
 or coalesce(origin_path,'') !~ '^/[a-z0-9/-]{0,239}$' or length(coalesce(source_channel,'')) not between 1 and 120 or source_channel ~ '[[:cntrl:]<>@?#&=]'
 or jsonb_typeof(fields) is distinct from 'object' or octet_length(fields::text)>24000
 or length(trim(coalesce(fields->>'name',''))) not between 1 and 160
 or (form_kind='contact' and length(trim(coalesce(fields->>'note','')))=0)
 or exists(select from jsonb_each(fields) f where jsonb_typeof(f.value)<>'string' or length(f.value#>>'{}')>6500)
 or fields-array['name','phone','email','note','source','dates','travelers','interests','selected','considered','quizAnswers','matchAnswers','fitScores','contextSource','signedIn','privacyAccepted']<>'{}'::jsonb
 or (fields ? 'privacyAccepted' and fields->>'privacyAccepted' is distinct from 'yes')
 then raise exception 'Invalid submission' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(45672,hashtext(ticket::text));
 select * into old_row from site_content_private.leads where id=ticket;
 if found then
   if old_row.payload<>fields or old_row.form<>form_kind then raise exception 'Submission conflict'; end if;
   return true;
 end if;
 if site_content_private.valid_lead_phone(fields->>'phone') is not true then
   raise exception 'Invalid phone number' using errcode='PT422';
 end if;
 -- A retry for a submission already received before this change keeps its original receipt.
 if fields->>'privacyAccepted' is distinct from 'yes' then
   raise exception 'Privacy policy acceptance required' using errcode='22023';
 end if;
 -- The three public submission RPCs all run this function. Serialize the
 -- bounded recent-lead check and insert, including submissions to different forms.
 perform pg_advisory_xact_lock(45674,1);
 if exists (
   select from site_content_private.leads where created_at>now()-interval '10 minutes'
   having count(*)>=60 or count(*) filter (where site_content_private.form_phone_key(payload->>'phone')
     =site_content_private.form_phone_key(fields->>'phone'))>=5
 ) then raise exception 'Please try later' using errcode='PT429'; end if;
 select config->>'turnstile' into widget from site_content_private.integrations where slot=1;
 if coalesce(widget,'')<>'' then
   select decrypted_secret into secret_value from vault.decrypted_secrets where name='hashvil_turnstile_secret';
   if secret_value is null or coalesce(length(challenge),0) not between 1 and 2048 then raise exception 'Verification required'; end if;
   select * into check_row from site_content_private.form_checks where form_checks.ticket=cms_receive_lead.ticket;
   if not found or check_row.token_hash<>md5(challenge) or check_row.created_at<now()-interval '5 minutes' then
     delete from site_content_private.form_verification_starts where started_at<=now()-interval '10 minutes';
     if (select count(*) from site_content_private.form_verification_starts)>=120 then
       raise exception 'Please try later' using errcode='PT429';
     end if;
     insert into site_content_private.form_verification_starts values(now());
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
