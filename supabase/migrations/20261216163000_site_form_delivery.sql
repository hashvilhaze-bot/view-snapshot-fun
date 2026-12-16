begin;
set local lock_timeout='5s';
-- Complete the switchover between submissions. New public leads are stored
-- even with notifications off, and are never queued for the old webhook.
alter table site_content_private.leads alter column delivery set default 'site_only';

-- Keep the existing scheduled housekeeping without posting personal data.
create or replace function site_content_private.deliver_leads() returns void
language plpgsql security definer set search_path='' as $$
begin
  delete from site_content_private.form_checks where created_at < now() - interval '10 minutes';
end;
$$;
revoke all on function site_content_private.deliver_leads() from public,anon,authenticated;

-- Expose the email job state to the CRM, never the notification envelope.
create or replace function site_content_private.sync_lead_mail_state() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update site_content_private.leads set delivery='mail_' || new.state
  where id=new.lead_id and form<>'manual' and delivery is distinct from 'mail_' || new.state;
  return null;
end;
$$;
revoke all on function site_content_private.sync_lead_mail_state() from public,anon,authenticated;
create or replace trigger sync_lead_mail_state after insert or update of state
on site_content_private.form_mail for each row execute function site_content_private.sync_lead_mail_state();

-- Remove only obsolete delivery copy on the unmodified privacy page.
-- Preserve editor drafts and retain a revision for rollback.
with revised as (
  update site_content_private.library_items
  set draft=replace(draft::text,'Make משמש להעברת פניות לצוות המטפל. ','')::jsonb,
      published=replace(published::text,'Make משמש להעברת פניות לצוות המטפל. ','')::jsonb,
      revision=revision+1,published_revision=revision+1,updated_at=now()
  where source_path='/privacy' and not trashed and draft=published and revision=published_revision
    and published::text like '%Make משמש להעברת פניות לצוות המטפל. %Resend%'
  returning id,revision,published
)
insert into site_content_private.library_versions(item,revision,action,doc)
select id,revision,'publish',published from revised;
commit;
