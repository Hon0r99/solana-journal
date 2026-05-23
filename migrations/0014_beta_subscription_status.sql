-- 0014_beta_subscription_status.sql — allow 'beta' as a subscription_status.
-- During the closed beta, new users are created with status 'beta' (full access, no trial
-- countdown, no Stripe). SQLite can't ALTER a CHECK constraint, so rebuild the users table
-- with 'beta' added to the allowed set. Reverse when leaving beta.
--
-- Child tables (sessions/trades/positions) reference users(id) by name; we DROP the old
-- table and RENAME the rebuilt one back to "users", so those references resolve again.

CREATE TABLE users_new (
  id                    TEXT PRIMARY KEY,
  email                 TEXT NOT NULL UNIQUE,
  wallet_address        TEXT NOT NULL,
  subscription_status   TEXT NOT NULL DEFAULT 'beta'
                          CHECK (subscription_status IN ('trial', 'active', 'cancelled', 'expired', 'beta')),
  subscription_type     TEXT
                          CHECK (subscription_type IN ('monthly', 'lifetime')),
  stripe_customer_id    TEXT,
  trial_ends_at         TEXT NOT NULL,
  subscription_ends_at  TEXT,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT INTO users_new (id, email, wallet_address, subscription_status, subscription_type,
  stripe_customer_id, trial_ends_at, subscription_ends_at, created_at, updated_at)
SELECT id, email, wallet_address, subscription_status, subscription_type,
  stripe_customer_id, trial_ends_at, subscription_ends_at, created_at, updated_at
FROM users;

DROP TABLE users;
ALTER TABLE users_new RENAME TO users;
