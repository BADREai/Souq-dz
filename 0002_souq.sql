-- SOUQ DZ marketplace schema

create table if not exists app_meta (
  key text primary key,
  value text not null
);

create table if not exists profiles (
  user_id text primary key,
  full_name text not null default '',
  phone text not null default '',
  avatar_url text,
  wilaya_code int,
  commune text not null default '',
  role text not null default 'user',
  account_status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id text primary key,
  name_ar text not null,
  name_fr text not null,
  icon text not null,
  sort_order int not null
);

create table if not exists wilayas (
  code int primary key,
  name_ar text not null,
  name_fr text not null
);

create table if not exists communes (
  id serial primary key,
  wilaya_code int not null references wilayas (code),
  name_ar text not null,
  name_fr text not null,
  unique (wilaya_code, name_ar)
);

create table if not exists seller_cards (
  seller_id text primary key,
  full_name text not null,
  wilaya_code int,
  commune text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists listings (
  id text primary key,
  seller_id text not null,
  title text not null,
  description text not null default '',
  category_id text not null,
  price_dzd integer not null,
  condition text not null,
  wilaya_code int not null,
  commune text not null,
  phone text not null,
  show_phone boolean not null default true,
  allow_chat boolean not null default true,
  negotiable boolean not null default false,
  delivery text not null,
  status text not null default 'active',
  featured boolean not null default false,
  views_count integer not null default 0,
  contacts_count integer not null default 0,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_status_created_idx on listings (status, created_at desc);
create index if not exists listings_category_idx on listings (category_id);
create index if not exists listings_wilaya_idx on listings (wilaya_code);
create index if not exists listings_seller_idx on listings (seller_id);

create table if not exists listing_images (
  id serial primary key,
  listing_id text not null references listings (id) on delete cascade,
  image_url text not null,
  sort_order int not null default 0
);

create unique index if not exists listing_images_order_idx on listing_images (listing_id, sort_order);

create table if not exists favorites (
  user_id text not null,
  listing_id text not null references listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists chats (
  id text primary key,
  listing_id text not null references listings (id) on delete cascade,
  buyer_id text not null,
  seller_id text not null,
  blocked_by text,
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id)
);

create table if not exists messages (
  id text primary key,
  chat_id text not null references chats (id) on delete cascade,
  sender_id text not null,
  message_type text not null default 'text',
  message_text text not null default '',
  image_url text,
  offer_dzd integer,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists messages_chat_idx on messages (chat_id, created_at);

create table if not exists reports (
  id text primary key,
  reporter_id text not null,
  listing_id text,
  reported_user_id text,
  chat_id text,
  reason text not null,
  details text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id text primary key,
  user_id text not null,
  type text not null,
  content text not null,
  href text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on notifications (user_id, is_read, created_at desc);

create table if not exists reviews (
  id text primary key,
  reviewer_id text not null,
  reviewed_user_id text not null,
  listing_id text not null,
  rating integer not null,
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (reviewer_id, listing_id)
);
