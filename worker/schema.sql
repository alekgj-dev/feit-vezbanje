-- D1 tables for the Вежбање Worker. Run once: npx wrangler d1 execute vezbanje --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS part (k TEXT NOT NULL, p TEXT NOT NULL, v TEXT NOT NULL, PRIMARY KEY (k, p));
CREATE TABLE IF NOT EXISTS hits (ip TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS hits_ip_t ON hits (ip, t);
