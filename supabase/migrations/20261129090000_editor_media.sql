-- Only the server promotes verified objects from the private inbox.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
select bucket,bucket,bucket='site-media-assets',25165824,array[
 'image/jpeg','image/png','image/webp','image/gif','image/avif','video/mp4','video/webm','application/gpx+xml','text/plain','text/csv','application/gzip',
 'application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]::text[] from unnest(array['site-media-inbox','site-media-assets']) as bucket
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Editors stage their own media" on storage.objects for insert to authenticated
with check (bucket_id='site-media-inbox' and (select public.cms_access()) is not null
 and name ~ '^[a-f0-9-]{36}\.[a-z0-9]{3,4}$');
create policy "Editors read their own media inbox" on storage.objects for select to authenticated
using (bucket_id='site-media-inbox' and owner_id=(select auth.uid())::text and (select public.cms_access()) is not null);
create policy "Editors clear their own media inbox" on storage.objects for delete to authenticated
using (bucket_id='site-media-inbox' and owner_id=(select auth.uid())::text and (select public.cms_access()) is not null);
