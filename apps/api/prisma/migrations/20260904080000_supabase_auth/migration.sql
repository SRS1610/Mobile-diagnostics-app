-- Credentials now live entirely in Supabase Auth (auth.users); this table
-- only mirrors profile/tenancy data and is keyed by the same id.
ALTER TABLE "users" DROP COLUMN "passwordHash";
