create table messages (id bigint generated always as identity primary key, enquiry_id bigint not null references enquiries,
  author_id uuid not null default auth.uid() references profiles, body text not null check (length(body) between 1 and 2000), created_at timestamptz not null default now());
alter table messages enable row level security;
create policy m_read on messages for select using (exists(select 1 from enquiries e where e.id=enquiry_id));
create policy m_add on messages for insert with check (author_id=auth.uid() and exists(select 1 from enquiries e where e.id=enquiry_id and (e.buyer_id=auth.uid() or owns_listing(e.listing_id))));
create trigger r7 before insert on messages for each row execute function limit_rate('100');
create function notify_message() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into notifications(user_id,body,link)
  select case when new.author_id=e.buyer_id then l.seller_id else e.buyer_id end, 'New chat message', '/messages/'||e.id
  from enquiries e join listings l on l.id=e.listing_id where e.id=new.enquiry_id;
  return new;
end $$;
create trigger n5 after insert on messages for each row execute function notify_message();

create table reviews (id bigint generated always as identity primary key, offer_id bigint not null unique references offers,
  seller_id uuid not null references profiles, rating int not null check (rating between 1 and 5), body text check (length(body)<=1000), created_at timestamptz not null default now());
alter table reviews enable row level security;
create function add_review(o bigint, stars int, msg text) returns void language plpgsql security definer set search_path=public as $$
begin
  insert into reviews(offer_id,seller_id,rating,body)
  select f.id,l.seller_id,stars,msg from offers f join listings l on l.id=f.listing_id where f.id=o and f.buyer_id=auth.uid() and f.status='accepted';
  if not found then raise exception 'Only the buyer on an accepted offer can review'; end if;
end $$;
revoke execute on function add_review from public, anon;
grant execute on function add_review to authenticated;
create view public_reviews as select id, seller_id, rating, body, created_at from reviews;
revoke all on public_reviews from anon, authenticated;
grant select on public_reviews to anon, authenticated;
