-- The pricing book is versioned as a unit so an Excel import either applies in full or not at all.
begin;
set local lock_timeout='5s';
create table site_content_private.trip_books (
  revision integer generated always as identity primary key,
  saved_at timestamptz not null default now(), actor text not null, data jsonb not null
);
insert into site_content_private.trip_books(actor,data) values ('system',
  '{"suppliers":[],"products":[],"rates":[],"margin":null}');
create table site_content_private.trips (
  id integer generated always as identity primary key,
  lead uuid unique not null references site_content_private.leads(id),
  rev int not null default 0,
  phase text not null default 'draft' check(phase in ('draft','request','chosen','ready','offered','booking','won','closed')),
  doc jsonb not null, chosen uuid, updated timestamptz not null default now()
);
create table site_content_private.trip_links (
  id uuid primary key default gen_random_uuid(),
  trip int not null references site_content_private.trips,
  secret text not null unique default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
  supplier text, recipient text, view_data jsonb not null,
  response jsonb, answered_at timestamptz, expires timestamptz not null,
  revoked boolean not null default false, issued_at timestamptz not null default now(),
  mail_id bigint, mailed_at timestamptz, mail_phase text
);
create unique index trip_recipient on site_content_private.trip_links(trip,coalesce(supplier,'')) where not revoked;
create table site_content_private.trip_log (
  trip int not null references site_content_private.trips,
  rev int not null, phase text not null, event text not null, actor text not null,
  saved_at timestamptz not null default now(), doc jsonb not null,
  primary key(trip,rev)
);
alter table site_content_private.trip_books enable row level security;
alter table site_content_private.trips enable row level security;
alter table site_content_private.trip_links enable row level security;
alter table site_content_private.trip_log enable row level security;
revoke all on site_content_private.trips,site_content_private.trip_books,site_content_private.trip_links,site_content_private.trip_log from public,anon,authenticated;

-- Keep manual CRM edits (notes and follow-up dates) from overriding a linked booking.
create function site_content_private.trip_lead_status() returns trigger
language plpgsql security definer set search_path='' as $$
declare p text;
begin
 select phase into p from site_content_private.trips where lead=new.id;
 if found then
   new.status:=case when p='won' then 'won' when p='closed' then 'irrelevant'
     when p in ('offered','booking') then 'offered' else 'working' end;
 end if;
 return new;
end $$;
revoke all on function site_content_private.trip_lead_status() from public,anon,authenticated;
create trigger trip_lead_status before update of status on site_content_private.leads
for each row when(old.status is distinct from new.status) execute function site_content_private.trip_lead_status();

-- Lock the trip before the link in both RPCs. The status and the new revision
-- commit together, including approvals received without a signed-in session.
create function site_content_private.trip_event(tid int,operation text,who_text text)
returns void language plpgsql security definer set search_path='' as $$
declare t site_content_private.trips; next_status text; label text;
begin
 update site_content_private.trips set rev=rev+1,updated=now() where id=tid returning * into strict t;
 insert into site_content_private.trip_log(trip,rev,phase,event,actor,doc)
 values(tid,t.rev,t.phase,operation,who_text,t.doc);
 insert into site_content_private.change_log(actor,action,target,detail)
 values(who_text,'trip',tid::text,operation);
 next_status:=case when t.phase='won' then 'won' when t.phase='closed' then 'irrelevant'
   when t.phase in ('offered','booking') then 'offered' else 'working' end;
 label:=case t.phase when 'draft' then 'הכנת מסלול' when 'request' then 'השוואת הצעות ספקים'
  when 'ready' then 'הצעה מוכנה לשליחה' when 'chosen' then 'נבחר ספק' when 'offered' then 'הצעה למטיילים'
  when 'booking' then 'ממתינים לאישור הזמנה מהספק' when 'won' then 'ההזמנה אושרה' else 'ללא עסקה' end;
 update site_content_private.leads set status=next_status,version=version+1
 where id=t.lead and archived_at is null and (status<>next_status or operation<>'save');
 if not exists(select from site_content_private.leads where id=t.lead and archived_at is null)
 then raise exception 'Archived lead' using errcode='22023'; end if;
 if operation<>'save' and operation<>'mail' then
   insert into site_content_private.lead_notes(lead_id,actor,body)
   values(t.lead,who_text,'עסקה '||tid||' · '||label||case operation when 'bid' then ' · התקבלה תשובה' else '' end);
 end if;
end $$;

-- Project a fresh allowlist for each recipient. Never serialize the internal
-- draft or trust a redaction flag in a browser.
create function site_content_private.trip_view(t site_content_private.trips, vendor text)
returns jsonb language plpgsql set search_path='' as $$
declare d jsonb:=t.doc; row_data jsonb; lines jsonb:='[]'; total numeric:=0;
 price numeric; line_cost numeric; basis numeric; nights jsonb; quote jsonb;
begin
 if coalesce((d->>'pax')::int,0) not between 1 and 999 or nullif(trim(d->>'dates'),'') is null
 or coalesce(jsonb_array_length(d->'items'),0) not between 1 and 150 then
  raise exception 'Incomplete trip' using errcode='22023'; end if;
 if vendor is null then
   basis:=(d->>'margin')::numeric;
   if basis is null or basis<0 or basis>=100 or basis<>round(basis,2) then raise exception 'Invalid margin' using errcode='22023'; end if;
   select response into strict quote from site_content_private.trip_links where id=t.chosen and trip=t.id and not revoked;
 end if;
 for row_data in select value from jsonb_array_elements(d->'items') loop
   if coalesce((row_data->>'qty')::int,0) not between 1 and 100000
   or nullif(trim(row_data->>'label'),'') is null
   or (row_data->>'unit'='person' and row_data->>'qty'<>d->>'pax')
   then raise exception 'Invalid item' using errcode='22023'; end if;
   if vendor is null then
    line_cost:=(row_data->>'cost')::bigint;
    if line_cost is null or line_cost<0 or line_cost is distinct from
      (quote->'costs'->>jsonb_array_length(lines))::bigint then raise exception 'Missing price' using errcode='22023'; end if;
    price:=coalesce((row_data->>'sale')::bigint,
      round(line_cost*(row_data->>'qty')::int*100/(100-basis)));
    if price<0 or price>900000000000 then raise exception 'Invalid price' using errcode='22023'; end if;
    total:=total+price;
    lines:=lines||jsonb_build_object('name',coalesce(nullif(row_data->>'title',''),row_data->>'label'),'amount',price);
   else
    lines:=lines||jsonb_build_object('name',row_data->>'label','unit',row_data->>'unit',
      'qty',(row_data->>'qty')::int,'cost',case when vendor=row_data->>'supplier' then (row_data->>'cost')::bigint end);
   end if;
 end loop;
 if vendor is null and total<=0 then raise exception 'Missing sale price' using errcode='22023'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',h->>'name','city',h->>'city','nights',h->>'nights',
   'stars',h->>'stars','url',h->>'url','rating',h->>'rating')),'[]') into nights from jsonb_array_elements(d->'hotels') h;
 return jsonb_build_object('id',t.id,'pax',d->'pax','dates',case when vendor is null then d->>'dates' else coalesce(nullif(trim(d->>'vendorDates'),''),d->>'dates') end,'hotels',nights) ||
 case when vendor is not null then jsonb_build_object('kind','supplier','itinerary',d->>'request','lines',lines)
 else jsonb_build_object('kind','client','name',d->>'name','title',d->>'title','itinerary',d->>'itinerary',
  'terms',d->>'terms','lines',case when (d->>'details')::boolean then lines else '[]'::jsonb end,'total',total) end;
end $$;

-- Mail is always initiated by a manager, with recipient and token taken
-- from the same server record. Use the existing verified sender and vault.
create function site_content_private.trip_email(ln site_content_private.trip_links,stage text)
returns bigint language plpgsql security definer set search_path='' as $$
declare key_value text; sender_address text; rid bigint; subject text; intro text;
begin
 select sender into sender_address from site_content_private.form_mail_connection where slot;
 select decrypted_secret into key_value from vault.decrypted_secrets where name='hashvil_resend_api_key';
 if key_value is null or nullif(sender_address,'') is null or not coalesce(site_content_private.mail_address(ln.recipient),false)
 then raise exception 'Missing mail setup' using errcode='P0002'; end if;
 if ln.supplier is null then
   subject:=case when stage='won' then 'אישור ההזמנה שלכם' else 'הצעת הטיול שלכם' end||' | השביל הזה';
   intro:=case when stage='won' then 'אישור ההזמנה שלכם מוכן. בקישור האישי תוכלו לעיין בפרטי הטיול ולשמור עותק.'
     else 'הצעת הטיול שלכם מוכנה. בקישור האישי תוכלו לעבור על המסלול, הלינה והמחיר, לאשר את ההצעה או לבקש שינוי.' end
     ||E'\n\nלשאלות אפשר להשיב ישירות למייל הזה. שמרו את הקישור לשימושכם בלבד.';
 else
   subject:=case stage when 'won' then 'Booking confirmation' when 'booking' then 'Booking request' else 'Trip request' end||' | Hashvil Haze';
   intro:=case stage when 'won' then 'Your booking confirmation is ready. Open the private link to review the details and save a copy.'
     when 'booking' then 'Please review the final trip details and confirm the booking or request changes using your private link.'
     else 'Please review the itinerary and quantities, check the unit rates and submit your quote using your private link.' end
     ||E'\n\nPlease keep this link private. You can reply to this email with any questions.';
 end if;
 select net.http_post(url:='https://api.resend.com/emails',
   headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||key_value,
      'Idempotency-Key','trip/'||ln.id||'/'||stage||'/'||floor(extract(epoch from now())/300)),
   body:=jsonb_build_object('from',case when ln.supplier is null then 'השביל הזה' else 'Hashvil Haze' end||' <'||sender_address||'>',
     'to',jsonb_build_array(ln.recipient),'reply_to','hashvilhaze@gmail.com',
     'subject',subject||' #'||ln.trip,'text',intro||E'\n\nhttps://hashvilhaze.co.il/trip-file#'||ln.secret),
   timeout_milliseconds:=10000) into rid;
 return rid;
end $$;

create function public.trip_admin(op text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_email text:=site_content_private.google_email(); t site_content_private.trips;
 l site_content_private.leads; b site_content_private.trip_books;
 ln site_content_private.trip_links; vendor jsonb; d jsonb:=args->'doc'; linked uuid:=(args->>'lead')::uuid;
 tid int:=(args->>'id')::int; v int:=(args->>'rev')::int; deadline timestamptz; reply_items jsonb; selected text;
begin
 if actor_email is null or not coalesce(public.cms_access() @> '{"role":"admin","crm":true}',false)
 then raise exception 'Denied' using errcode='42501'; end if;
 if octet_length(args::text)>4000000 then raise exception 'Too large' using errcode='22023'; end if;
 if op='index' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'lead',x.lead,'name',x.doc->>'name',
   'title',x.doc->>'title','dates',x.doc->>'dates','pax',x.doc->'pax','phase',x.phase,'updated',x.updated)
   order by x.updated desc) from site_content_private.trips x join site_content_private.leads y on x.lead=y.id
   where y.archived_at is null),'[]');
 end if;
 if op='book_save' then perform pg_advisory_xact_lock(6705279); end if;
 select * into strict b from site_content_private.trip_books order by revision desc limit 1;
 if op='book_save' then
   if b.revision is distinct from v then raise exception 'Book changed' using errcode='40001';end if;
   if not coalesce(jsonb_typeof(d->'products')='array' and jsonb_typeof(d->'suppliers')='array'
       and jsonb_typeof(d->'rates')='array',false) or (d->>'margin')::numeric not between 0 and 99.99
     or exists(select from jsonb_array_elements(d->'rates') r group by r->>'supplier',r->>'product',r->>'unit',r->>'pax' having count(*)>1)
     or exists(select from jsonb_array_elements(d->'products') p group by lower(trim(p->>'code')) having count(*)>1)
     or exists(select from jsonb_array_elements(d->'suppliers') s group by lower(trim(s->>'name')) having count(*)>1)
   then raise exception 'Invalid catalog' using errcode='22023'; end if;
   insert into site_content_private.trip_books(actor,data) values(actor_email,d) returning * into b;
   insert into site_content_private.change_log(actor,action,target,detail)
    values(actor_email,'trip_book',b.revision::text,'עדכון מחירון');
 end if;
 if op in ('book','book_save') then return jsonb_build_object('rev',b.revision,'data',b.data);end if;
 if op='create' then
   -- A retry or second click must open the existing deal, not duplicate it.
   perform pg_advisory_xact_lock(hashtext(linked::text));
   select * into t from site_content_private.trips where lead=linked;
   if not found then
     select * into strict l from site_content_private.leads where id=linked and archived_at is null for update;
     if l.status in ('irrelevant','won') then raise exception 'Lead closed' using errcode='22023';end if;
     insert into site_content_private.trips(lead,doc) values(linked,jsonb_build_object(
       'name',coalesce(l.payload->>'name',''),'phone',coalesce(l.payload->>'phone',''),
       'email',coalesce(l.payload->>'email',''),'dates',coalesce(l.payload->>'dates',''),
       'pax',case when l.payload->>'travelers' ~ '^[1-9][0-9]{0,2}$' then (l.payload->>'travelers')::int end,
       'notes',concat_ws(E'\n',l.payload->>'travelers',l.payload->>'note',l.payload->>'interests',l.payload->>'selected',l.payload->>'considered',l.payload->>'quizAnswers'),
       'title','הטיול שלכם בהימלאיה','margin',b.data->'margin','itinerary','','request','','terms','',
       'details',false,'items','[]'::jsonb,'hotels','[]'::jsonb
     )) returning * into t;
     perform site_content_private.trip_event(t.id,'create',actor_email);
   end if;
   return to_jsonb(t.id);
 end if;
 select * into strict t from site_content_private.trips where id=tid for update;
 if op='get' then
   return to_jsonb(t)||jsonb_build_object(
    'links',coalesce((select jsonb_agg((to_jsonb(a)-'secret')||jsonb_build_object(
      'token',case when not a.revoked and a.expires>now() then a.secret end,
      'delivery',case when a.mail_id is null then null when r.status_code between 200 and 299 then 'accepted'
        when r.status_code is not null then 'failed' else 'unknown' end) order by a.issued_at desc)
      from site_content_private.trip_links a left join net._http_response r on a.mail_id=r.id where a.trip=tid),'[]'),
    'history',coalesce((select jsonb_agg(to_jsonb(h)-'doc' order by h.rev desc) from site_content_private.trip_log h where h.trip=tid),'[]'));
 end if;
 if t.rev is distinct from v then raise exception 'Changed' using errcode='40001'; end if;
 if op='save' and t.phase in ('draft','chosen') then
   if octet_length(d::text)>150000 or jsonb_typeof(d->'items') is distinct from 'array'
     or jsonb_typeof(d->'hotels') is distinct from 'array' or jsonb_array_length(d->'items')>150
     or (d->>'margin')::numeric not between 0 and 99.99 then raise exception 'Invalid draft' using errcode='22023'; end if;
   -- Only customer-facing fields and sale amounts may change after selecting a quote.
   if t.phase='chosen' and ((d-array['items','margin','itinerary','name','phone','email','title','terms','details','notes','validity','picks'])
     is distinct from (t.doc-array['items','margin','itinerary','name','phone','email','title','terms','details','notes','validity','picks'])
     or (select jsonb_agg(x-array['title','sale'] order by i) from jsonb_array_elements(d->'items') with ordinality z(x,i))
     is distinct from (select jsonb_agg(x-array['title','sale'] order by i) from jsonb_array_elements(t.doc->'items') with ordinality z(x,i)))
    then raise exception 'Reopen' using errcode='22023'; end if;
   update site_content_private.trips set doc=d where id=tid;
 elsif op='request' and t.phase in ('draft','request') then
   if nullif(trim(t.doc->>'request'),'') is null or coalesce(jsonb_array_length(args->'suppliers'),0) not between 1 and 25
     then raise exception 'Incomplete' using errcode='22023'; end if;
   for selected in select jsonb_array_elements_text(args->'suppliers') loop
     select * into strict vendor from jsonb_array_elements(b.data->'suppliers') x where x->>'id'=selected;
     insert into site_content_private.trip_links(trip,supplier,recipient,view_data,expires)
       values(tid,selected,vendor->>'email',site_content_private.trip_view(t,selected),now()+interval '30 days');
   end loop;
   update site_content_private.trips set phase='request' where id=tid;
 elsif op='choose' and t.phase='request' then
   select * into strict ln from site_content_private.trip_links where id=(args->>'link')::uuid and trip=tid and supplier is not null
     and response->>'action'='quote' and not revoked and expires>now();
   select jsonb_agg((x||jsonb_build_object('supplier',ln.supplier,'cost',ln.response->'costs'->(i::int-1),
     'source','bid','sale',null)) order by i) into reply_items from jsonb_array_elements(t.doc->'items') with ordinality z(x,i);
   update site_content_private.trips set phase='chosen',chosen=ln.id,doc=jsonb_set(doc,'{items}',reply_items) where id=tid;
   update site_content_private.trip_links set revoked=true where trip=tid and id<>ln.id;
 elsif op='offer' and t.phase='chosen' then
   deadline:=now()+make_interval(days=>coalesce((args->>'days')::int,14));
   if deadline<=now() or deadline>now()+interval '90 days' or nullif(trim(t.doc->>'itinerary'),'') is null
    or nullif(trim(t.doc->>'terms'),'') is null or nullif(trim(t.doc->>'title'),'') is null
    then raise exception 'Incomplete' using errcode='22023';end if;
   insert into site_content_private.trip_links(trip,recipient,view_data,expires)
     values(tid,t.doc->>'email',site_content_private.trip_view(t,null),deadline);
   update site_content_private.trip_links set expires=deadline+interval '14 days' where id=t.chosen;
   update site_content_private.trips set phase='ready' where id=tid;
 elsif op='shared' and t.phase='ready' and exists(select from site_content_private.trip_links where trip=tid and supplier is null and not revoked and expires>now()) then
   update site_content_private.trips set phase='offered' where id=tid;
 elsif op in ('revise','close','restore') and t.phase<>'won' then
   d:=t.doc;
   if op='restore' then
     select doc into strict d from site_content_private.trip_log where trip=tid and rev=(args->>'restore')::int;
   end if;
   update site_content_private.trip_links set revoked=true where trip=tid;
   update site_content_private.trips set phase=case when op='close' then 'closed' else 'draft' end,chosen=null,doc=d where id=tid;
 elsif op='mail' then
   select * into strict ln from site_content_private.trip_links where trip=tid and id=(args->>'link')::uuid and not revoked and expires>now();
   if t.phase='ready' and ln.supplier is null then
     update site_content_private.trips set phase='offered' where id=tid returning * into t;
   end if;
   if ln.mail_phase=t.phase and ln.mailed_at>now()-interval '5 minutes' then raise exception 'Already queued' using errcode='22023';end if;
   update site_content_private.trip_links set mail_id=site_content_private.trip_email(ln,t.phase),mailed_at=now(),mail_phase=t.phase where id=ln.id;
 else raise exception 'Invalid transition' using errcode='22023'; end if;
 perform site_content_private.trip_event(tid,op,actor_email);
 return to_jsonb(tid);
end $$;

create function public.trip_reply(ticket text, reply jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 t site_content_private.trips; ln site_content_private.trip_links; act text:=reply->>'action';
 answer jsonb; side text;
begin
 if ticket is null or ticket !~ '^[0-9a-f]{64}$' or octet_length(reply::text)>20000 then
   raise exception 'Invalid' using errcode='22023';end if;
 select x.* into strict t from site_content_private.trips x join site_content_private.trip_links a on x.id=a.trip
   where a.secret=ticket for update of x;
 select * into strict ln from site_content_private.trip_links where secret=ticket and not revoked and expires>now() for update;
 if not exists(select from site_content_private.leads where id=t.lead and archived_at is null)
 then raise exception 'Unavailable' using errcode='22023';end if;
 side:=case when ln.supplier is null then 'מטיילים' else 'ספק' end;
 if reply is not null then
   answer:=jsonb_build_object('action',act,'note',left(coalesce(reply->>'note',''),3000));
   if t.phase='request' and ln.supplier is not null and ln.response is null and act in ('quote','decline') then
     if act='quote' then
       if jsonb_typeof(reply->'costs') is distinct from 'array'
         or jsonb_array_length(reply->'costs')<>jsonb_array_length(ln.view_data->'lines')
         or exists(select from jsonb_array_elements(reply->'costs') n where jsonb_typeof(n)<>'number'
             or n::text !~ '^[0-9]{1,9}$') then raise exception 'Invalid rates' using errcode='22023'; end if;
       answer:=answer||jsonb_build_object('costs',reply->'costs');
     end if;
     act:='bid';
   elsif t.phase in ('ready','offered') and ln.supplier is null and ln.response is null and act in ('accept','changes') then
     if act='accept' then
       update site_content_private.trips set phase='booking' where id=t.id;
       update site_content_private.trip_links set expires=now()+interval '30 days' where trip=t.id and not revoked;
     else update site_content_private.trips set phase='offered' where id=t.id;
     end if;
   elsif t.phase='booking' and ln.id=t.chosen and ln.response->>'action'='quote' and act in ('confirm','changes') and not (ln.response?'booking') then
     answer:=ln.response||jsonb_build_object('booking',answer);
     if act='confirm' then
       update site_content_private.trips set phase='won' where id=t.id;
       update site_content_private.trip_links set expires=now()+interval '90 days' where trip=t.id and not revoked;
     end if;
   else raise exception 'Closed' using errcode='40001'; end if;
   update site_content_private.trip_links set response=answer,answered_at=now() where id=ln.id returning * into ln;
   perform site_content_private.trip_event(t.id,act,side);
   select * into strict t from site_content_private.trips where id=t.id;
 end if;
 -- The supplier can never read the client's messages or selling price (and vice versa).
 return ln.view_data||jsonb_build_object('phase',case when ln.supplier is not null and t.phase in ('chosen','ready','offered') then 'request' else t.phase end,
  'response',ln.response,'expires',ln.expires,'answered',ln.answered_at,'confirmed',case when t.phase='won' then
    (select h.saved_at from site_content_private.trip_log h where h.trip=t.id and h.event='confirm' limit 1) end);
end $$;
revoke all on function site_content_private.trip_view(site_content_private.trips,text),
  site_content_private.trip_event(int,text,text),site_content_private.trip_email(site_content_private.trip_links,text),
  public.trip_admin(text,jsonb),public.trip_reply(text,jsonb) from public,anon,authenticated;
grant execute on function public.trip_admin(text,jsonb) to authenticated;
grant execute on function public.trip_reply(text,jsonb) to anon,authenticated;
commit;
