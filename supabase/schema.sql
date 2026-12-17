-- Dapur Bersama. Run once in the SQL Editor of a new Supabase project.
begin;
set local search_path = pg_catalog, public, extensions;

-- Trigram indexing supports case-insensitive substring searches on recipe titles.
create extension if not exists pg_trgm with schema extensions;

create table public.categories (
  id smallint primary key,
  name text not null unique check (name ~ '[^[:space:]]'),
  sort_order smallint not null unique check (sort_order > 0)
);

insert into public.categories (id, name, sort_order) values
  (1, 'Breakfast', 1), (2, 'Lunch', 2), (3, 'Dinner', 3),
  (4, 'Dessert', 4), (5, 'Snack', 5), (6, 'Drink', 6);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (name ~ '[^[:space:]]'),
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (title ~ '[^[:space:]]'),
  description text not null default '',
  image_url text not null check (image_url ~ '[^[:space:]]'),
  category_id smallint not null references public.categories(id),
  prep_time_minutes integer not null check (prep_time_minutes >= 0),
  cook_time_minutes integer not null check (cook_time_minutes >= 0),
  servings integer not null check (servings >= 1),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  position integer not null check (position >= 1),
  name text not null check (name ~ '[^[:space:]]'),
  quantity text not null check (quantity ~ '[^[:space:]]'),
  unit text not null check (unit in (
    'g', 'kg', 'ml', 'cup', 'tbsp', 'tsp', 'pcs', 'cloves', 'pinch', 'bunch'
  )),
  unique (recipe_id, position)
);

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  position integer not null check (position >= 1),
  instruction text not null check (instruction ~ '[^[:space:]]'),
  photo_url text,
  unique (recipe_id, position)
);

create table public.recipe_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table public.recipe_bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table public.recipe_comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipes_feed_idx on public.recipes (created_at desc, id);
create index recipes_author_idx on public.recipes (author_id, created_at desc);
create index recipes_category_idx on public.recipes (category_id, created_at desc);
create index recipes_title_idx on public.recipes using gin (title gin_trgm_ops);
-- The client requests recipe_likes(count) alongside recipes.
create index recipe_likes_recipe_idx on public.recipe_likes (recipe_id);
create index recipe_bookmarks_recipe_idx on public.recipe_bookmarks (recipe_id);
create index recipe_comments_recipe_idx on public.recipe_comments (recipe_id, created_at desc);
create index recipe_comments_user_idx on public.recipe_comments (user_id);

create function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_profile before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger touch_recipe before update on public.recipes
  for each row execute function public.set_updated_at();
create trigger touch_comment before update on public.recipe_comments
  for each row execute function public.set_updated_at();

-- The auth service creates this profile even when email confirmation is enabled.
create function public.create_signup_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1),
    'Cook'
  ));
  return new;
end;
$$;

create trigger create_dapur_profile after insert on auth.users
  for each row execute function public.create_signup_profile();

revoke all on function public.create_signup_profile() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.recipe_likes enable row level security;
alter table public.recipe_bookmarks enable row level security;
alter table public.recipe_comments enable row level security;

revoke all on public.categories, public.profiles, public.recipes, public.recipe_ingredients,
  public.recipe_steps, public.recipe_likes, public.recipe_bookmarks, public.recipe_comments
  from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.profiles, public.recipes, public.recipe_ingredients,
  public.recipe_steps, public.recipe_likes, public.recipe_comments
  to anon, authenticated;
grant select on public.recipe_bookmarks to authenticated;
grant insert (id, name, bio, avatar_url), update (name, bio, avatar_url)
  on public.profiles to authenticated;
grant insert (author_id, title, description, image_url, category_id, prep_time_minutes,
              cook_time_minutes, servings, difficulty),
      update (title, description, image_url, category_id, prep_time_minutes,
              cook_time_minutes, servings, difficulty), delete
  on public.recipes to authenticated;
grant insert (recipe_id, position, name, quantity, unit), update (position, name, quantity, unit), delete
  on public.recipe_ingredients to authenticated;
grant insert (recipe_id, position, instruction, photo_url), update (position, instruction, photo_url), delete
  on public.recipe_steps to authenticated;
grant insert (user_id, recipe_id), delete
  on public.recipe_likes, public.recipe_bookmarks to authenticated;
grant insert (user_id, recipe_id, body), update (body), delete
  on public.recipe_comments to authenticated;

create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy profiles_read on public.profiles for select to anon, authenticated using (true);
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy recipes_read on public.recipes for select to anon, authenticated using (true);
create policy recipes_insert on public.recipes for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy recipes_update on public.recipes for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy recipes_delete on public.recipes for delete to authenticated
  using (author_id = (select auth.uid()));

create policy recipe_ingredients_read on public.recipe_ingredients for select to anon, authenticated using (true);
create policy recipe_ingredients_insert on public.recipe_ingredients for insert to authenticated
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_ingredients.recipe_id and r.author_id = (select auth.uid())
  ));
create policy recipe_ingredients_update on public.recipe_ingredients for update to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_ingredients.recipe_id and r.author_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_ingredients.recipe_id and r.author_id = (select auth.uid())
  ));
create policy recipe_ingredients_delete on public.recipe_ingredients for delete to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_ingredients.recipe_id and r.author_id = (select auth.uid())
  ));

create policy recipe_steps_read on public.recipe_steps for select to anon, authenticated using (true);
create policy recipe_steps_insert on public.recipe_steps for insert to authenticated
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_steps.recipe_id and r.author_id = (select auth.uid())
  ));
create policy recipe_steps_update on public.recipe_steps for update to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_steps.recipe_id and r.author_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.recipes r
    where r.id = recipe_steps.recipe_id and r.author_id = (select auth.uid())
  ));
create policy recipe_steps_delete on public.recipe_steps for delete to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_steps.recipe_id and r.author_id = (select auth.uid())
  ));

create policy likes_read on public.recipe_likes for select to anon, authenticated using (true);
create policy likes_insert on public.recipe_likes for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy likes_delete on public.recipe_likes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy bookmarks_read on public.recipe_bookmarks for select to authenticated
  using (user_id = (select auth.uid()));
create policy bookmarks_insert on public.recipe_bookmarks for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy bookmarks_delete on public.recipe_bookmarks for delete to authenticated
  using (user_id = (select auth.uid()));

create policy comments_read on public.recipe_comments for select to anon, authenticated using (true);
create policy comments_insert on public.recipe_comments for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy comments_update on public.recipe_comments for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy comments_delete on public.recipe_comments for delete to authenticated
  using (user_id = (select auth.uid()));

-- Pass NULL for p_recipe_id on creation. Array order defines the saved positions.
-- Each ingredient has name, quantity, unit. Each step has instruction and optional photo_url.
create function public.save_recipe(
  p_recipe_id uuid,
  p_title text,
  p_description text,
  p_image_url text,
  p_category_id smallint,
  p_prep_time_minutes integer,
  p_cook_time_minutes integer,
  p_servings integer,
  p_difficulty text,
  p_ingredients jsonb,
  p_steps jsonb
) returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_recipe_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in to save a recipe.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_ingredients) is distinct from 'array'
     or jsonb_typeof(p_steps) is distinct from 'array' then
    raise exception 'Ingredients and steps must be arrays.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_ingredients) = 0 or jsonb_array_length(p_steps) = 0 then
    raise exception 'Add at least one ingredient and one step.' using errcode = '22023';
  end if;

  if p_recipe_id is null then
    insert into public.recipes (
      author_id, title, description, image_url, category_id,
      prep_time_minutes, cook_time_minutes, servings, difficulty
    ) values (
      v_user_id, btrim(p_title), coalesce(btrim(p_description), ''), btrim(p_image_url),
      p_category_id, p_prep_time_minutes, p_cook_time_minutes, p_servings, p_difficulty
    ) returning id into v_recipe_id;
  else
    -- Updating the parent serializes concurrent replacements of the same recipe.
    update public.recipes
    set title = btrim(p_title),
        description = coalesce(btrim(p_description), ''),
        image_url = btrim(p_image_url),
        category_id = p_category_id,
        prep_time_minutes = p_prep_time_minutes,
        cook_time_minutes = p_cook_time_minutes,
        servings = p_servings,
        difficulty = p_difficulty
    where id = p_recipe_id and author_id = v_user_id
    returning id into v_recipe_id;
    if not found then
      raise exception 'Recipe unavailable or not owned by you.' using errcode = '42501';
    end if;

    delete from public.recipe_ingredients where recipe_id = v_recipe_id;
    delete from public.recipe_steps where recipe_id = v_recipe_id;
  end if;

  -- Any invalid child raises a constraint error, rolling back the entire call.
  insert into public.recipe_ingredients (recipe_id, position, name, quantity, unit)
  select v_recipe_id, ord::integer, btrim(item ->> 'name'),
         btrim(item ->> 'quantity'), item ->> 'unit'
  from jsonb_array_elements(p_ingredients) with ordinality as items(item, ord);

  insert into public.recipe_steps (recipe_id, position, instruction, photo_url)
  select v_recipe_id, ord::integer, btrim(item ->> 'instruction'),
         nullif(btrim(item ->> 'photo_url'), '')
  from jsonb_array_elements(p_steps) with ordinality as items(item, ord);

  return v_recipe_id;
end;
$$;

revoke all on function public.save_recipe(
  uuid, text, text, text, smallint, integer, integer, integer, text, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.save_recipe(
  uuid, text, text, text, smallint, integer, integer, integer, text, jsonb, jsonb
) to authenticated;

-- Public URLs allow image downloads. Object listing, upserts and removal
-- are limited to the signed-in user's folder in these two buckets.
insert into storage.buckets (id, name, public) values
  ('recipe-images', 'recipe-images', true),
  ('avatars', 'avatars', true);

create policy dapur_images_select on storage.objects for select to authenticated
  using (
    bucket_id in ('recipe-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy dapur_images_insert on storage.objects for insert to authenticated
  with check (
    bucket_id in ('recipe-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy dapur_images_update on storage.objects for update to authenticated
  using (
    bucket_id in ('recipe-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('recipe-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy dapur_images_delete on storage.objects for delete to authenticated
  using (
    bucket_id in ('recipe-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
