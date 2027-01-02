-- AlterTable
ALTER TABLE "users" ADD COLUMN     "phone_country_code" TEXT;

-- CreateTable
CREATE TABLE "countries" (
    "code" VARCHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "dial_code" TEXT NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("code")
);

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_phone_country_code_fkey" FOREIGN KEY ("phone_country_code") REFERENCES "countries"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed: countries offered in the signup phone dropdown.
INSERT INTO "countries" ("code", "name", "dial_code") VALUES
  ('IN', 'India', '+91'),
  ('US', 'United States', '+1'),
  ('GB', 'United Kingdom', '+44'),
  ('AE', 'United Arab Emirates', '+971'),
  ('SG', 'Singapore', '+65'),
  ('AU', 'Australia', '+61'),
  ('CA', 'Canada', '+1'),
  ('DE', 'Germany', '+49');
