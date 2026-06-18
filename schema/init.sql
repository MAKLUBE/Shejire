-- =========================================================
-- SHEJIRE MVP + TREE DATABASE
-- PostgreSQL / Supabase
-- Tables:
-- users
-- relatives
-- relative_relations
-- Storage bucket:
-- relative-photos
-- =========================================================

create extension if not exists "pgcrypto";

-- =========================================================
-- STORAGE BUCKET FOR RELATIVE PHOTOS
-- =========================================================

insert into storage.buckets (id, name, public)
values ('relative-photos', 'relative-photos', true)
on conflict (id) do update
set public = excluded.public;

-- =========================================================
-- RESET TABLES
-- WARNING: this deletes old data
-- =========================================================

drop table if exists relative_relations cascade;
drop table if exists relatives cascade;
drop table if exists users cascade;

-- =========================================================
-- USERS
-- Telegram Mini App users
-- =========================================================

create table users (
    id bigserial primary key,

    telegram_id bigint unique not null,

    first_name text,
    last_name text,
    username text,
    photo_url text,

    gender text default 'unknown',

    created_at timestamp with time zone default now(),

    constraint users_gender_check
        check (gender in ('male', 'female', 'unknown'))
);

-- =========================================================
-- RELATIVES
-- User's relatives
-- =========================================================

create table relatives (
    id uuid primary key default gen_random_uuid(),

    user_id bigint not null references users(id) on delete cascade,

    full_name text not null,

    -- Photo file path in Supabase Storage bucket `relative-photos`
    -- Example: user_1/relative_uuid/avatar.jpg
    photo_path text,

    -- Үш жұрт
    jurt_type text not null default 'oz_jurt',

    -- Technical relation for backend logic
    -- Example: mother, uncle, cousin, mother_in_law
    relation_to_user text not null,

    -- Nice label for UI
    -- Example: Ана, Нағашы аға, Қайын аға, Ене
    relation_label text,

    gender text default 'unknown',

    birth_date date,

    is_alive boolean default true,
    death_date date,

    -- Reminder logic
    contact_frequency_days int not null default 30,
    last_contact_at timestamp with time zone,
    last_contact_type text,

    -- Contact info
    phone text,
    telegram_username text,
    instagram_username text,

    notes text,

    created_at timestamp with time zone default now(),
    updated_at timestamp with time zone default now(),

    constraint relatives_jurt_type_check
        check (jurt_type in (
            'oz_jurt',
            'nagashy_jurt',
            'kaiyn_jurt'
        )),

    constraint relatives_gender_check
        check (gender in (
            'male',
            'female',
            'unknown'
        )),

    constraint relatives_last_contact_type_check
        check (
            last_contact_type is null
            or last_contact_type in (
                'call',
                'message',
                'met',
                'visited',
                'coffee',
                'other'
            )
        ),

    constraint relatives_contact_frequency_check
        check (contact_frequency_days > 0)
);

-- =========================================================
-- RELATIVE_RELATIONS
-- Tree connections between relatives
-- =========================================================

create table relative_relations (
    id uuid primary key default gen_random_uuid(),

    user_id bigint not null references users(id) on delete cascade,

    source_relative_id uuid not null references relatives(id) on delete cascade,
    target_relative_id uuid not null references relatives(id) on delete cascade,

    relation_type text not null,

    created_at timestamp with time zone default now(),

    constraint relative_relations_not_self_check
        check (source_relative_id <> target_relative_id),

    constraint relative_relations_type_check
        check (relation_type in (
            'parent_of',
            'spouse_of',
            'sibling_of'
        )),

    unique (user_id, source_relative_id, target_relative_id, relation_type)
);

-- =========================================================
-- UPDATED_AT AUTO UPDATE
-- =========================================================

create or replace function set_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger relatives_set_updated_at
before update on relatives
for each row
execute function set_updated_at();

-- =========================================================
-- INDEXES
-- =========================================================

create index idx_relatives_user_id
    on relatives(user_id);

create index idx_relatives_user_jurt
    on relatives(user_id, jurt_type);

create index idx_relatives_last_contact_at
    on relatives(last_contact_at);

create index idx_relative_relations_user_id
    on relative_relations(user_id);

create index idx_relative_relations_source
    on relative_relations(source_relative_id);

create index idx_relative_relations_target
    on relative_relations(target_relative_id);

-- =========================================================
-- DONE
-- =========================================================