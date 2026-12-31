-- A private link can become unavailable between opening the email and viewing it.
-- Return no document for a retired link. Reject writes without changing any deal.
create or replace function public.trip_reply(ticket text, reply jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 t site_content_private.trips; ln site_content_private.trip_links; act text:=reply->>'action';
 answer jsonb; side text;
begin
 if ticket is null or ticket !~ '^[0-9a-f]{64}$' or octet_length(reply::text)>20000 then
   raise exception 'Invalid' using errcode='22023';end if;
 select x.* into t from site_content_private.trips x join site_content_private.trip_links a on x.id=a.trip
   where a.secret=ticket for update of x;
 select * into ln from site_content_private.trip_links where secret=ticket and trip=t.id and not revoked and expires>now() for update;
 if not found or not exists(select from site_content_private.leads where id=t.lead and archived_at is null) then
   if reply is null then return null; end if;
   raise exception 'Unavailable' using errcode='22023';
 end if;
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
-- CREATE OR REPLACE preserves the existing execution grants.
