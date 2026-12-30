create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text, full_name text, company text,
  role text not null default 'buyer' check (role in ('buyer','seller','admin','compliance','manager','finance')),
  verification text not null default 'Unverified' check (verification in ('Unverified','Identity checked','Company checked','Licence reviewed'))
);
create function has_role(variadic r text[]) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role=any(r)) $$;

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id,email,full_name,company,role) values (new.id,new.email,new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'company',
    case when new.raw_user_meta_data->>'role'='seller' then 'seller' else 'buyer' end);
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();

create table listings (
  id bigint generated always as identity primary key,
  seller_id uuid not null default auth.uid() references profiles,
  commodity text not null check (commodity in ('Gold','Copper','Cobalt','Tantalum','Other')),
  ref text generated always as ('RMX-' || case commodity when 'Gold' then 'AU' when 'Copper' then 'CU' when 'Cobalt' then 'CO' when 'Tantalum' then 'TA' else 'OT' end || '-' || lpad(id::text, greatest(4,length(id::text)), '0')) stored,
  origin text not null, quantity numeric not null check (quantity>0), unit text not null,
  grade text not null, assay_status text not null, price_note text not null, delivery text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended','withdrawn')),
  reason text, created_at timestamptz not null default now()
);
create function listing_is_live(l bigint) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from listings where id=l and status='approved') $$;
create function owns_listing(l bigint) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from listings where id=l and seller_id=auth.uid()) $$;

create table enquiries (
  id bigint generated always as identity primary key,
  listing_id bigint not null references listings,
  buyer_id uuid not null default auth.uid() references profiles,
  message text not null check (length(message) between 5 and 2000),
  reply text, created_at timestamptz not null default now()
);
create table rfqs (
  id bigint generated always as identity primary key,
  buyer_id uuid not null default auth.uid() references profiles,
  commodity text not null, quantity text not null, origin_pref text, destination text not null, requirements text,
  status text not null default 'open' check (status in ('open','matched','closed')),
  created_at timestamptz not null default now()
);
create table deals (
  id bigint generated always as identity primary key,
  listing_id bigint not null references listings,
  value_usd numeric not null check (value_usd>0),
  rate numeric not null check (rate between 0 and 100),
  payer text not null check (payer in ('seller','buyer','split')),
  fee_usd numeric generated always as (round(value_usd*rate/100,2)) stored,
  status text not null default 'due' check (status in ('due','paid','overdue','waived','disputed')),
  created_at timestamptz not null default now()
);
create table audit_log (id bigint generated always as identity primary key, actor uuid, tbl text, action text, data jsonb, at timestamptz default now());
create function audit() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into audit_log(actor,tbl,action,data) values (auth.uid(),tg_table_name,tg_op,to_jsonb(new)); return new; end $$;
create trigger a1 after insert or update on listings for each row execute function audit();
create trigger a2 after update on profiles for each row execute function audit();
create trigger a3 after insert or update on deals for each row execute function audit();

create function admin_set_user(uid uuid, new_role text, new_verification text) returns void language plpgsql security definer set search_path=public as $$
begin
  if has_role('admin') then update profiles set role=new_role, verification=new_verification where id=uid;
  elsif has_role('compliance') then update profiles set verification=new_verification where id=uid;
  else raise exception 'Not allowed'; end if;
end $$;

alter table profiles enable row level security;
alter table listings enable row level security;
alter table enquiries enable row level security;
alter table rfqs enable row level security;
alter table deals enable row level security;
alter table audit_log enable row level security;

create policy p_read on profiles for select using (id=auth.uid() or has_role('admin','compliance','manager'));
create policy l_read on listings for select using (seller_id=auth.uid() or has_role('admin','compliance','manager','finance'));
create policy l_add on listings for insert with check (seller_id=auth.uid() and status='pending' and has_role('seller'));
create policy l_staff on listings for update using (has_role('admin','compliance','manager'));
create policy l_withdraw on listings for update using (seller_id=auth.uid()) with check (seller_id=auth.uid() and status='withdrawn');
create policy e_read on enquiries for select using (buyer_id=auth.uid() or owns_listing(listing_id) or has_role('admin','manager'));
create policy e_add on enquiries for insert with check (buyer_id=auth.uid() and listing_is_live(listing_id));
create policy e_reply on enquiries for update using (owns_listing(listing_id));
create policy r_read on rfqs for select using (buyer_id=auth.uid() or has_role('admin','manager'));
create policy r_add on rfqs for insert with check (buyer_id=auth.uid() and status='open');
create policy r_staff on rfqs for update using (has_role('admin','manager'));
create policy d_all on deals for all using (has_role('admin','finance')) with check (has_role('admin','finance'));
create policy a_read on audit_log for select using (has_role('admin'));

revoke insert, update on enquiries from anon, authenticated;
grant insert (listing_id, message), update (reply) on enquiries to authenticated;

-- Public marketplace: approved listings only, no seller identity beyond company name
create view public_listings as
  select l.id,l.ref,l.commodity,l.origin,l.quantity,l.unit,l.grade,l.assay_status,l.price_note,l.delivery,p.company,p.verification
  from listings l join profiles p on p.id=l.seller_id where l.status='approved';
revoke all on public_listings from anon, authenticated;
grant select on public_listings to anon, authenticated;
