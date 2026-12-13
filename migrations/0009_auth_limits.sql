CREATE TABLE auth_limits (
 bucket TEXT PRIMARY KEY NOT NULL,
 expires INTEGER NOT NULL,
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 30)
);
CREATE INDEX auth_limit_expiry ON auth_limits(expires);
