-- Run only in a disposable project after seeding an authenticated administrator
-- with CRM access. All writes roll back. No mail or network calls.
begin;
do $$
declare
  sample uuid:=gen_random_uuid();
  bid1 text; bid2 text; client_token text; customer jsonb; t jsonb; k int; b jsonb;
  key1 text:=gen_random_uuid()::text; key2 text:=gen_random_uuid()::text;
begin
  b:=public.trip_admin('book');
  perform public.trip_admin('book_save',jsonb_build_object('rev',b->'rev','doc',
    jsonb_build_object('margin',20,'products','[]'::jsonb,'rates','[]'::jsonb,
      'suppliers',jsonb_build_array(jsonb_build_object('name','A','id',key1),jsonb_build_object('name','B','id',key2)))));
  insert into site_content_private.leads(id,form,origin_page,channel,payload,delivery)
    values(sample,'manual','demo','direct','{"name":"Demo","email":"test@example.invalid","dates":"June","travelers":"2","note":"internal only"}','manual');
  k:=public.trip_admin('create',jsonb_build_object('lead',sample))::int;
  assert public.trip_admin('create',jsonb_build_object('lead',sample))::int=k;
  t:=public.trip_admin('get',jsonb_build_object('id',k));
  perform public.trip_admin('save',jsonb_build_object('id',k,'rev',1,
    'doc',(t->'doc')||jsonb_build_object('request','Test','itinerary','Sample','terms','Demo only',
    'items',jsonb_build_array(jsonb_build_object('cost',10000,'label','Trek','qty',2,'unit','person','supplier',key1)))));
  perform public.trip_admin('request',jsonb_build_object('id',k,'rev',2,'suppliers',jsonb_build_array(key1,key2)));
  select secret into strict bid1 from site_content_private.trip_links where trip=k and supplier=key1;
  select secret into strict bid2 from site_content_private.trip_links where trip=k and supplier=key2;
  assert public.trip_reply(bid1)#>>'{lines,0,cost}'='10000';
  assert public.trip_reply(bid2)#>>'{lines,0,cost}' is null;
  assert public.trip_reply(bid1)::text not like '%internal only%';
  perform public.trip_reply(bid1,'{"action":"quote","costs":[10000],"note":"vendor only"}');
  perform public.trip_reply(bid2,'{"action":"quote","costs":[11200]}');
  perform public.trip_admin('choose',jsonb_build_object('id',k,'rev',5,'link',
    (select id from site_content_private.trip_links where secret=bid1)));
  assert public.trip_reply(bid2) is null, 'Other supplier still has access';
  assert public.trip_reply(repeat('0',64)) is null, 'Missing link must not return data';
  begin
    perform public.trip_reply(bid2,'{"action":"decline"}');
    raise exception 'Revoked recipient could write';
  exception when invalid_parameter_value then null;end;
  update site_content_private.trip_links set expires=now()-interval '1 minute' where secret=bid1;
  assert public.trip_reply(bid1) is null, 'Expired link returned data';
  update site_content_private.trip_links set expires=now()+interval '1 day' where secret=bid1;
  perform public.trip_admin('offer',jsonb_build_object('id',k,'rev',6));
  assert (select status='working' from site_content_private.leads where id=sample);
  perform public.trip_admin('shared',jsonb_build_object('id',k,'rev',7));
  select secret into strict client_token from site_content_private.trip_links where trip=k and supplier is null;
  customer:=public.trip_reply(client_token);
  assert customer->>'total'='25000' and customer->'lines'='[]'::jsonb;
  assert customer::text !~ 'vendor only|internal only|margin|cost|10000';
  begin
    perform public.trip_reply(bid1,'{"action":"confirm"}');
    raise exception 'Premature booking';
  exception when serialization_failure then null;end;
  perform public.trip_reply(client_token,'{"action":"accept"}');
  assert (select status='offered' from site_content_private.leads where id=sample);
  perform public.trip_reply(bid1,'{"action":"confirm"}');
  assert (select status='won' from site_content_private.leads where id=sample);
  assert public.trip_reply(bid1)->>'phase'='won' and public.trip_reply(client_token)->>'phase'='won';
  begin
    perform public.trip_reply(bid1,'{"action":"confirm"}');
    raise exception 'Duplicate approval';
  exception when serialization_failure then null;end;
end $$;
rollback;
