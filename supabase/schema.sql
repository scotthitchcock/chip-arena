-- ============================================================
-- CHIP ARENA — Supabase schema
-- Run this once in your Supabase project: SQL Editor > New query > paste > Run.
-- ============================================================

-- 1. Ratings table (one row per chip, keyed by the id used in the app)
create table if not exists public.chips (
  id         text primary key,
  rating     double precision not null default 1500,
  wins       integer          not null default 0,
  losses     integer          not null default 0,
  updated_at timestamptz      not null default now()
);

-- 2. Seed the chips (ids must match CHIPS in src/ChipArena.jsx).
--    Safe to re-run: existing rows are left untouched.
insert into public.chips (id) values
  ('lays-classic'),
  ('doritos-nacho'),
  ('doritos-coolranch'),
  ('cheetos'),
  ('flamin-hot'),
  ('pringles-original'),
  ('ruffles-original'),
  ('tostitos-scoops'),
  ('fritos'),
  ('sunchips'),
  ('funyuns'),
  ('takis-fuego'),
  ('kettle-seasalt'),
  ('capecod'),
  ('missvickies'),
  ('utz'),
  ('pirates-booty'),
  ('stacys'),
  ('terra'),
  ('popchips'),
  ('bugles'),
  ('zapps-voodoo'),
  ('wise'),
  ('lays-scno'),
  ('doritos-sweetchili'),
  ('tostitos-lime'),
  ('pringles-scno'),
  ('kettle-bbq'),
  ('lays-bbq'),
  ('lays-saltvinegar'),
  ('lays-cheddar'),
  ('lays-limon'),
  ('lays-dillpickle'),
  ('lays-kettle'),
  ('doritos-flaminhot'),
  ('doritos-dinamita'),
  ('doritos-spicynacho'),
  ('cheetos-puffs'),
  ('cheetos-jalapeno'),
  ('cheetos-flaminhot-puffs'),
  ('ruffles-cheddar'),
  ('ruffles-flaminhot'),
  ('pringles-bbq'),
  ('pringles-cheddar'),
  ('pringles-saltvinegar'),
  ('pringles-pizza'),
  ('tostitos-cantina'),
  ('tostitos-original'),
  ('fritos-chilicheese'),
  ('fritos-honeybbq'),
  ('sunchips-original'),
  ('sunchips-salsa'),
  ('kettle-saltvinegar'),
  ('kettle-jalapeno'),
  ('capecod-saltvinegar'),
  ('capecod-waffle'),
  ('utz-saltvinegar'),
  ('utz-cheeseballs'),
  ('herrs'),
  ('herrs-saltvinegar'),
  ('wise-cheezdoodles'),
  ('olddutch'),
  ('jays'),
  ('bettermade'),
  ('grippos'),
  ('middleswarth'),
  ('goldenflake'),
  ('martins'),
  ('dirty'),
  ('zapps-original'),
  ('route11'),
  ('boulder'),
  ('deepriver'),
  ('tims'),
  ('uglies'),
  ('ontheborder'),
  ('garden-of-eatin'),
  ('latejuly'),
  ('siete'),
  ('beanitos'),
  ('quest'),
  ('popcorners'),
  ('hippeas'),
  ('veggie-straws'),
  ('harvest-snaps'),
  ('bare-apple'),
  ('terra-sweetpotato'),
  ('takis-blue'),
  ('sabritas'),
  ('andycapp'),
  ('chesters-fries'),
  ('walkers-cheeseonion'),
  ('walkers-readysalted'),
  ('hula-hoops'),
  ('monster-munch'),
  ('wotsits'),
  ('pringles-paprika'),
  ('calbee-shrimp'),
  ('piknik'),
  ('popchips-bbq'),
  ('tims-jalapeno'),
  ('tims-saltvinegar'),
  ('tims-honeybbq'),
  ('tims-cheddarsourcream'),
  ('tims-wasabi'),
  ('tims-lightlysalted'),
  ('capecod-mesquite'),
  ('capecod-scno'),
  ('capecod-pepper'),
  ('capecod-jalapeno'),
  ('capecod-russet'),
  ('capecod-whitecheddar'),
  ('capecod-waves'),
  ('capecod-waves-cheddar'),
  ('capecod-waves-bbq'),
  ('hawaiian-mauionion')
on conflict (id) do nothing;

-- 3. Atomic vote function.
--    Computes Elo on the server and locks both rows in a deterministic
--    order so simultaneous votes can never clobber each other.
create or replace function public.apply_vote(winner text, loser text)
returns table (
  d_w int,
  d_l int,
  winner_rating double precision,
  loser_rating double precision
)
language plpgsql
security definer
set search_path = public
as $$
declare
  k    constant int := 32;
  rw   double precision;
  rl   double precision;
  ew   double precision;
  dw   int;
  dl   int;
  lo   text := least(winner, loser);
  hi   text := greatest(winner, loser);
begin
  if winner = loser then
    raise exception 'a chip cannot play itself';
  end if;

  -- lock both rows up front, in id order, to avoid deadlocks
  perform 1 from public.chips where id in (lo, hi) order by id for update;

  select rating into rw from public.chips where id = winner;
  select rating into rl from public.chips where id = loser;
  if rw is null or rl is null then
    raise exception 'unknown chip: % or %', winner, loser;
  end if;

  ew := 1.0 / (1.0 + power(10.0, (rl - rw) / 400.0));
  dw := round((k * (1 - ew))::numeric)::int;
  dl := round((k * (0 - (1 - ew)))::numeric)::int;

  update public.chips
     set rating = rating + dw, wins = wins + 1, updated_at = now()
   where id = winner;
  update public.chips
     set rating = rating + dl, losses = losses + 1, updated_at = now()
   where id = loser;

  return query select dw, dl, rw + dw, rl + dl;
end;
$$;

-- 4. Row Level Security.
--    Anyone (the anon key) may READ the ladder, but cannot write rows
--    directly — all writes go through apply_vote(), which runs as the
--    table owner thanks to `security definer`. This stops people from
--    hand-editing ratings via the public API.
alter table public.chips enable row level security;

drop policy if exists "public read chips" on public.chips;
create policy "public read chips"
  on public.chips for select
  to anon, authenticated
  using (true);

-- 5. Let the public call the vote function.
grant execute on function public.apply_vote(text, text) to anon, authenticated;

-- ------------------------------------------------------------
-- To RESET the whole ladder later, run:
--   update public.chips set rating = 1500, wins = 0, losses = 0;
-- ------------------------------------------------------------
