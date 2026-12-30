create table documents (id bigint generated always as identity primary key, owner_id uuid not null default auth.uid() references profiles,
  kind text not null, path text not null, expires_on date, status text not null default 'pending' check (status in ('pending','accepted','rejected')), created_at timestamptz default now());
create table saved (user_id uuid not null default auth.uid() references profiles, listing_id bigint not null references listings, primary key (user_id,listing_id));
create table reports (id bigint generated always as identity primary key, reporter_id uuid not null default auth.uid() references profiles,
  listing_id bigint not null references listings, reason text not null, status text not null default 'open' check (status in ('open','resolved')));
create table subscriptions (id bigint generated always as identity primary key, user_id uuid not null references profiles,
  plan text not null check (plan in ('Basic','Verified','Enterprise','Buyer')), price_usd numeric not null check (price_usd>=0),
  status text not null default 'active' check (status in ('active','overdue','cancelled')), renews_on date);
alter table documents enable row level security;
alter table saved enable row level security;
alter table reports enable row level security;
alter table subscriptions enable row level security;
create policy doc_read on documents for select using (owner_id=auth.uid() or has_role('admin','compliance'));
create policy doc_add on documents for insert with check (owner_id=auth.uid() and status='pending' and path like auth.uid()::text || '/%');
create policy doc_review on documents for update using (has_role('admin','compliance'));
create policy saved_own on saved for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy rep_add on reports for insert with check (reporter_id=auth.uid() and status='open');
create policy rep_read on reports for select using (has_role('admin','compliance'));
create policy rep_edit on reports for update using (has_role('admin','compliance'));
create policy sub_own on subscriptions for select using (user_id=auth.uid());
create policy sub_fin on subscriptions for all using (has_role('admin','finance')) with check (has_role('admin','finance'));
create policy p_fin on profiles for select using (has_role('finance'));
create trigger a4 after insert or update on documents for each row execute function audit();
create trigger a5 after insert or update on subscriptions for each row execute function audit();
create view public_suppliers as select company, verification from profiles where role='seller' and verification<>'Unverified';
revoke all on public_suppliers from anon, authenticated;
grant select on public_suppliers to anon, authenticated;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
  values ('documents','documents',false,5242880,'{application/pdf,image/jpeg,image/png}');
create policy doc_upload on storage.objects for insert to authenticated with check (bucket_id='documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy doc_open on storage.objects for select to authenticated using (bucket_id='documents' and ((storage.foldername(name))[1]=auth.uid()::text or public.has_role('admin','compliance')));
