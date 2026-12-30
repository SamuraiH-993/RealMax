-- Staff powers now require two-factor login (enforced by the database)
create or replace function has_role(variadic r text[]) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role=any(r) and (role in ('buyer','seller') or coalesce(auth.jwt()->>'aal','')='aal2')) $$;

create table offers (id bigint generated always as identity primary key, listing_id bigint not null references listings,
  buyer_id uuid not null references profiles, author_id uuid not null references profiles,
  price_usd numeric not null check (price_usd>0), quantity numeric not null check (quantity>0), note text check (length(note)<=1000),
  status text not null default 'open' check (status in ('open','accepted','rejected','countered')), created_at timestamptz not null default now());
create unique index one_open_offer on offers(listing_id,buyer_id) where status='open';
alter table offers enable row level security;
create policy o_read on offers for select using (buyer_id=auth.uid() or owns_listing(listing_id) or has_role('admin','manager'));

create function make_offer(l bigint, b uuid, price numeric, qty numeric, msg text) returns void language plpgsql security definer set search_path=public as $$
declare buyer uuid := coalesce(b, auth.uid());
begin
  if auth.uid() is null or not listing_is_live(l) then raise exception 'Listing not available'; end if;
  if buyer=auth.uid() then
    if owns_listing(l) then raise exception 'You cannot offer on your own listing'; end if;
  elsif not (owns_listing(l) and exists(select 1 from offers where listing_id=l and buyer_id=buyer)) then raise exception 'Not allowed';
  end if;
  update offers set status='countered' where listing_id=l and buyer_id=buyer and status='open';
  insert into offers(listing_id,buyer_id,author_id,price_usd,quantity,note) values (l,buyer,auth.uid(),price,qty,msg);
end $$;
create function respond_offer(o bigint, accept boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  update offers set status=case when accept then 'accepted' else 'rejected' end
   where id=o and status='open' and author_id<>auth.uid() and (buyer_id=auth.uid() or owns_listing(listing_id)) and listing_is_live(listing_id);
  if not found then raise exception 'Offer cannot be answered'; end if;
end $$;
revoke execute on function make_offer, respond_offer from public, anon;
grant execute on function make_offer, respond_offer to authenticated;

create table notifications (id bigint generated always as identity primary key, user_id uuid not null references profiles,
  body text not null, link text not null, read boolean not null default false, created_at timestamptz not null default now());
alter table notifications enable row level security;
create policy n_read on notifications for select using (user_id=auth.uid());
create policy n_mark on notifications for update using (user_id=auth.uid());
revoke insert, update on notifications from anon, authenticated;
grant update (read) on notifications to authenticated;

create function notify() returns trigger language plpgsql security definer set search_path=public as $$
declare seller uuid;
begin
  if tg_table_name in ('offers','enquiries') then select seller_id into seller from listings where id=new.listing_id; end if;
  if tg_table_name='offers' then
    if tg_op='INSERT' then insert into notifications(user_id,body,link) values (case when new.author_id=seller then new.buyer_id else seller end,'New offer on listing #'||new.listing_id,'/offers');
    elsif new.status in ('accepted','rejected') then insert into notifications(user_id,body,link) values (new.author_id,'Your offer was '||new.status,'/offers'); end if;
  elsif tg_table_name='enquiries' then
    if tg_op='INSERT' then insert into notifications(user_id,body,link) values (seller,'New enquiry on listing #'||new.listing_id,'/dashboard');
    else insert into notifications(user_id,body,link) values (new.buyer_id,'The supplier replied to your enquiry','/dashboard'); end if;
  elsif tg_table_name='listings' then
    if new.status<>old.status then insert into notifications(user_id,body,link) values (new.seller_id,'Listing '||new.ref||' is now '||new.status,'/dashboard'); end if;
  elsif new.status<>old.status then insert into notifications(user_id,body,link) values (new.owner_id,'Your '||new.kind||' document was '||new.status,'/account');
  end if;
  return new;
end $$;
create trigger n1 after insert or update on offers for each row execute function notify();
create trigger n2 after insert or update on enquiries for each row execute function notify();
create trigger n3 after update on listings for each row execute function notify();
create trigger n4 after update on documents for each row execute function notify();

-- Rate limits per user per hour
create table rate_hits (user_id uuid, action text, at timestamptz not null default now());
create index on rate_hits(user_id,action,at);
alter table rate_hits enable row level security;
create function limit_rate() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then return new; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text||tg_table_name));
  if (select count(*) from rate_hits where user_id=auth.uid() and action=tg_table_name and at>now()-interval '1 hour') >= tg_argv[0]::int
  then raise exception 'Too many requests. Try again later.'; end if;
  insert into rate_hits(user_id,action) values (auth.uid(),tg_table_name);
  return new;
end $$;
create trigger r1 before insert on enquiries for each row execute function limit_rate('20');
create trigger r2 before insert on offers for each row execute function limit_rate('30');
create trigger r3 before insert on rfqs for each row execute function limit_rate('10');
create trigger r4 before insert on reports for each row execute function limit_rate('10');
create trigger r5 before insert on documents for each row execute function limit_rate('20');
create trigger r6 before insert on listings for each row execute function limit_rate('20');

create policy d_seller on deals for select using (owns_listing(listing_id) and payer<>'buyer');
create trigger a6 after insert or update on offers for each row execute function audit();
