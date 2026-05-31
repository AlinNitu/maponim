-- Add language to businesses. The build endpoint reads this and passes it
-- to the AI prompts + uses it to translate hardcoded UI strings. Existing
-- rows default to 'en' so nothing breaks for sites built before this column.

alter table public.businesses
  add column if not exists language text not null default 'en'
  check (language in ('en', 'es'));
