-- Keep public wall content readable while routing card writes through code-gated RPCs.
create extension if not exists pgcrypto with schema extensions;

alter table public.published_wall_cards enable row level security;
revoke insert, update, delete on public.published_wall_cards from anon, authenticated;
grant select on public.published_wall_cards to anon, authenticated;

drop policy if exists published_wall_cards_public_read on public.published_wall_cards;
create policy published_wall_cards_public_read
  on public.published_wall_cards for select to anon, authenticated
  using (true);

create table if not exists public.published_wall_card_codes (
  card_number integer primary key references public.published_wall_cards(card_number) on delete cascade,
  code_hash text not null,
  failed_attempts integer not null default 0 check (failed_attempts between 0 and 5),
  locked_until timestamptz
);
alter table public.published_wall_card_codes enable row level security;
revoke all on public.published_wall_card_codes from public, anon, authenticated;

create table if not exists public.published_wall_card_edit_sessions (
  token_hash text primary key,
  card_number integer not null references public.published_wall_cards(card_number) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists published_wall_card_edit_sessions_expiry_idx
  on public.published_wall_card_edit_sessions (expires_at);
alter table public.published_wall_card_edit_sessions enable row level security;
revoke all on public.published_wall_card_edit_sessions from public, anon, authenticated;

create or replace function public.publish_wall_card(
  p_card_number integer, p_name text, p_information text, p_country_code text,
  p_links jsonb, p_image_data text, p_thumbnail_data text, p_edit_code text
) returns void
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if p_card_number not between 1 and 10000
     or p_edit_code !~ '^[0-9]{6}$'
     or char_length(p_name) not between 1 and 80
     or char_length(coalesce(p_information, '')) > 1000
     or jsonb_typeof(coalesce(p_links, '[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(p_links, '[]'::jsonb)) > 20
     or p_image_data is null or p_thumbnail_data is null then
    raise exception 'Invalid card data';
  end if;
  insert into public.published_wall_cards
    (card_number, name, information, country_code, links, image_data, thumbnail_data)
  values
    (p_card_number, p_name, coalesce(p_information, ''), p_country_code,
     coalesce(p_links, '[]'::jsonb), p_image_data, p_thumbnail_data);
  insert into public.published_wall_card_codes (card_number, code_hash)
  values (p_card_number, crypt(p_edit_code, gen_salt('bf', 12)));
end;
$$;

create or replace function public.verify_wall_card_edit_code(
  p_card_number integer, p_edit_code text
) returns text
language plpgsql security definer
set search_path = public, extensions
as $$
declare
  saved public.published_wall_card_codes%rowtype;
  token text;
begin
  select * into saved from public.published_wall_card_codes
    where card_number = p_card_number for update;
  if not found or p_edit_code is null or p_edit_code !~ '^[0-9]{6}$' then
    return null;
  end if;
  if saved.locked_until is not null and saved.locked_until > now() then
    return null;
  end if;
  if crypt(p_edit_code, saved.code_hash) <> saved.code_hash then
    update public.published_wall_card_codes
      set failed_attempts = case when failed_attempts >= 4 then 5 else failed_attempts + 1 end,
          locked_until = case when failed_attempts >= 4 then now() + interval '15 minutes' else locked_until end
      where card_number = p_card_number;
    return null;
  end if;
  update public.published_wall_card_codes set failed_attempts = 0, locked_until = null
    where card_number = p_card_number;
  delete from public.published_wall_card_edit_sessions where expires_at <= now();
  token := encode(gen_random_bytes(32), 'hex');
  insert into public.published_wall_card_edit_sessions (token_hash, card_number, expires_at)
    values (encode(digest(token, 'sha256'), 'hex'), p_card_number, now() + interval '15 minutes');
  return token;
end;
$$;

create or replace function public.update_published_wall_card(
  p_card_number integer, p_session_token text, p_name text, p_information text,
  p_country_code text, p_links jsonb, p_image_data text, p_thumbnail_data text
) returns void
language plpgsql security definer
set search_path = public, extensions
as $$
begin
  if p_session_token is null or not exists (
    select 1 from public.published_wall_card_edit_sessions
    where token_hash = encode(digest(p_session_token, 'sha256'), 'hex')
      and card_number = p_card_number and expires_at > now()
  ) then
    raise exception 'Editing authorization expired. Verify your code again.';
  end if;
  if char_length(p_name) not between 1 and 80
     or char_length(coalesce(p_information, '')) > 1000
     or jsonb_typeof(coalesce(p_links, '[]'::jsonb)) <> 'array'
     or jsonb_array_length(coalesce(p_links, '[]'::jsonb)) > 20
     or p_image_data is null or p_thumbnail_data is null then
    raise exception 'Invalid card data';
  end if;
  update public.published_wall_cards set name = p_name, information = coalesce(p_information, ''),
    country_code = p_country_code, links = coalesce(p_links, '[]'::jsonb),
    image_data = p_image_data, thumbnail_data = p_thumbnail_data, updated_at = now()
    where card_number = p_card_number;
  if not found then raise exception 'Card not found'; end if;
end;
$$;

revoke all on function public.publish_wall_card(integer, text, text, text, jsonb, text, text, text) from public;
revoke all on function public.verify_wall_card_edit_code(integer, text) from public;
revoke all on function public.update_published_wall_card(integer, text, text, text, text, jsonb, text, text) from public;
grant execute on function public.publish_wall_card(integer, text, text, text, jsonb, text, text, text) to anon, authenticated;
grant execute on function public.verify_wall_card_edit_code(integer, text) to anon, authenticated;
grant execute on function public.update_published_wall_card(integer, text, text, text, text, jsonb, text, text) to anon, authenticated;
