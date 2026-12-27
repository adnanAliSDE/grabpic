create policy "uploaders can read their pending photos"
on public.photos
for select
to authenticated
using (
  uploader_id = (select auth.uid())
  and status in ('reserved', 'uploading')
);