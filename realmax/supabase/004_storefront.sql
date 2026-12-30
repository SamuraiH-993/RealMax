alter table listings add column image_path text;
create or replace view public_listings as
  select l.id,l.ref,l.commodity,l.origin,l.quantity,l.unit,l.grade,l.assay_status,l.price_note,l.delivery,p.company,p.verification,l.seller_id,l.image_path
  from listings l join profiles p on p.id=l.seller_id where l.status='approved';
create or replace view public_suppliers as select company, verification, id from profiles where role='seller' and verification<>'Unverified';
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types) values ('photos','photos',true,3145728,'{image/jpeg,image/png,image/webp}');
create policy photo_up on storage.objects for insert to authenticated with check (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
-- A new photo sends the listing back for review
create function set_photo(l bigint, p text) returns void language plpgsql security definer set search_path=public as $$
begin
  update listings set image_path=p, status='pending' where id=l and seller_id=auth.uid() and status<>'suspended' and p like auth.uid()::text||'/%';
  if not found then raise exception 'Not allowed'; end if;
end $$;
revoke execute on function set_photo from public, anon;
grant execute on function set_photo to authenticated;
