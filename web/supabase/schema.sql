-- Esquema de la base de datos para Alquileres de Santa Cruz
-- Ejecutar en Supabase → SQL Editor → New query → pegar todo → Run

create table if not exists rentals (
  id                bigint generated always as identity primary key,
  source_id         text unique not null,
  listing_url       text,
  data_source       text,
  title             text,
  description       text,
  price             numeric,
  price_original    numeric,
  price_status      text,
  currency          text default 'BOB',
  location          text,
  zone              text,
  anillo            integer,
  area_m2           integer,
  bedrooms          integer,
  bathrooms         integer,
  furnished         boolean,
  parking           boolean,
  property_type     text,
  months_advance    integer,
  months_guarantee  integer,
  has_commission    boolean,
  image_urls        jsonb default '[]'::jsonb,
  posted_at         timestamptz,
  is_active         boolean default true,
  scraped_at        timestamptz,
  parse_confidence  numeric default 0,
  needs_review      boolean default false,
  updated_at        timestamptz default now()
);

create index if not exists idx_rentals_zone     on rentals(zone);
create index if not exists idx_rentals_price    on rentals(price);
create index if not exists idx_rentals_bedrooms on rentals(bedrooms);

-- Histórico de precios
create table if not exists price_history (
  id          bigint generated always as identity primary key,
  source_id   text not null references rentals(source_id) on delete cascade,
  price       numeric,
  currency    text,
  recorded_at timestamptz default now()
);

create or replace function track_price_change()
returns trigger as $$
begin
  if (tg_op = 'INSERT') or (new.price is distinct from old.price) then
    insert into price_history(source_id, price, currency) values (new.source_id, new.price, new.currency);
  end if;
  return null;
end;
$$ language plpgsql;

drop trigger if exists trg_track_price on rentals;
create trigger trg_track_price after insert or update on rentals
  for each row execute function track_price_change();

-- Lista negra (eliminados)
create table if not exists excluded_listings (
  id bigint generated always as identity primary key,
  source_id text unique, listing_url text, reason text, excluded_at timestamptz default now()
);

-- Configuración (tipo de cambio USD)
create table if not exists settings (key text primary key, value text);
insert into settings(key, value) values ('usd_rate', '6.96') on conflict (key) do nothing;

-- Seguridad: lectura pública, escritura solo con service key
alter table rentals           enable row level security;
alter table price_history     enable row level security;
alter table excluded_listings enable row level security;
alter table settings          enable row level security;
drop policy if exists "lectura publica rentals" on rentals;
create policy "lectura publica rentals" on rentals for select using (true);
drop policy if exists "lectura publica settings" on settings;
create policy "lectura publica settings" on settings for select using (true);
