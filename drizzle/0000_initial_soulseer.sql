CREATE TYPE role AS ENUM ('client', 'reader', 'admin');
CREATE TYPE reading_type AS ENUM ('chat', 'voice', 'video');
CREATE TYPE reading_status AS ENUM ('pending', 'accepted', 'in_progress', 'completed', 'cancelled');
CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'refunded');
CREATE TYPE transaction_type AS ENUM ('top_up', 'reading_charge', 'reader_credit', 'platform_fee', 'payout', 'adjustment', 'premium_message');
CREATE TYPE forum_category AS ENUM ('General', 'Readings', 'Spiritual Growth', 'Ask a Reader', 'Announcements');

CREATE TABLE users (
  id serial PRIMARY KEY,
  auth0_id varchar(255) NOT NULL UNIQUE,
  email varchar(255) NOT NULL UNIQUE,
  username varchar(80) NOT NULL UNIQUE,
  full_name varchar(160) NOT NULL,
  role role NOT NULL DEFAULT 'client',
  bio text,
  specialties text[],
  profile_image text,
  pricing_chat integer NOT NULL DEFAULT 299,
  pricing_voice integer NOT NULL DEFAULT 499,
  pricing_video integer NOT NULL DEFAULT 699,
  account_balance integer NOT NULL DEFAULT 0,
  is_online boolean NOT NULL DEFAULT false,
  stripe_account_id varchar(255),
  stripe_customer_id varchar(255),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE readings (
  id serial PRIMARY KEY,
  reader_id integer NOT NULL REFERENCES users(id),
  client_id integer NOT NULL REFERENCES users(id),
  type reading_type NOT NULL,
  status reading_status NOT NULL DEFAULT 'pending',
  price_per_minute integer NOT NULL,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  duration integer NOT NULL DEFAULT 0,
  total_price integer NOT NULL DEFAULT 0,
  payment_status payment_status NOT NULL DEFAULT 'pending',
  chat_transcript jsonb,
  rating integer,
  review text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE transactions (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id),
  type transaction_type NOT NULL,
  amount integer NOT NULL,
  balance_before integer NOT NULL,
  balance_after integer NOT NULL,
  reading_id integer REFERENCES readings(id),
  stripe_id varchar(255),
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE forum_posts (
  id serial PRIMARY KEY,
  user_id integer NOT NULL REFERENCES users(id),
  title varchar(120) NOT NULL,
  content text NOT NULL,
  category forum_category NOT NULL,
  flag_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE forum_comments (
  id serial PRIMARY KEY,
  post_id integer NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id),
  content text NOT NULL,
  flag_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE forum_flags (
  id serial PRIMARY KEY,
  post_id integer REFERENCES forum_posts(id) ON DELETE CASCADE,
  comment_id integer REFERENCES forum_comments(id) ON DELETE CASCADE,
  reporter_id integer NOT NULL REFERENCES users(id),
  reason varchar(500) NOT NULL,
  reviewed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT forum_flags_target_check CHECK ((post_id IS NOT NULL)::int + (comment_id IS NOT NULL)::int = 1)
);

CREATE TABLE premium_messages (
  id serial PRIMARY KEY,
  client_id integer NOT NULL REFERENCES users(id),
  reader_id integer NOT NULL REFERENCES users(id),
  content text NOT NULL,
  response_content text,
  response_price integer NOT NULL DEFAULT 0,
  unlocked_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX users_role_online_idx ON users(role, is_online);
CREATE INDEX readings_client_idx ON readings(client_id, created_at DESC);
CREATE INDEX readings_reader_idx ON readings(reader_id, created_at DESC);
CREATE INDEX transactions_user_idx ON transactions(user_id, created_at DESC);
CREATE INDEX forum_posts_category_created_idx ON forum_posts(category, created_at DESC);
CREATE INDEX forum_flags_review_queue_idx ON forum_flags(reviewed_at, created_at DESC);
CREATE INDEX premium_messages_client_idx ON premium_messages(client_id, created_at DESC);
CREATE INDEX premium_messages_reader_idx ON premium_messages(reader_id, created_at DESC);
