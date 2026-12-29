-- Website chat assistant: exchange rates and daily limits, readable only by the website's server.
-- The token itself is never stored here. After running this file, save its hash:
--   insert into private.chat_access (token_hash) values ('<sha256 hex of CHAT_DB_TOKEN>');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.chat_access (
    id integer primary key default 1 check (id = 1),
    token_hash text not null,
    -- Many phones in Algeria share one address, so the limit per address is generous.
    address_limit integer not null default 150,
    daily_limit integer not null default 500
);

create table if not exists private.chat_usage (
    day date not null,
    address text not null,
    messages integer not null default 0,
    primary key (day, address)
);

alter table private.chat_access enable row level security;
alter table private.chat_usage enable row level security;

-- Counts one message and returns the rates set in the management app.
create or replace function public.chat_open(p_token text, p_address text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
    access private.chat_access;
    today date := (now() at time zone 'Africa/Algiers')::date;
    from_address integer;
    from_everyone integer;
begin
    select * into access from private.chat_access
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
    if not found then
        raise exception 'not allowed' using errcode = '42501';
    end if;

    insert into private.chat_usage as usage (day, address, messages)
    values (today, left(p_address, 64), 1)
    on conflict (day, address) do update set messages = usage.messages + 1
    returning messages into from_address;

    if from_address > access.address_limit then
        return json_build_object('allowed', false);
    end if;

    insert into private.chat_usage as usage (day, address, messages)
    values (today, 'everyone', 1)
    on conflict (day, address) do update set messages = usage.messages + 1
    returning messages into from_everyone;

    delete from private.chat_usage where day < today - 30;

    return json_build_object(
        'allowed', from_everyone <= access.daily_limit,
        'dzd_per_usdt', (select value from public.settings where key = 'exchange_rate_dzd_usdt'),
        'krw_per_usdt', (select value from public.settings where key = 'exchange_rate_usdt_krw'),
        'korea_costs_krw', (select value from public.settings where key = 'korea_costs_krw')
    );
end;
$$;

revoke all on function public.chat_open(text, text) from public, authenticated;
grant execute on function public.chat_open(text, text) to anon;
