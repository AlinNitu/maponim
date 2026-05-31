-- Add color theme to businesses. The build endpoint reads this and stamps
-- it onto the generated site so the renderer can apply the matching accent
-- color. Existing rows default to 'teal' (the original accent).

alter table public.businesses
  add column if not exists theme text not null default 'teal'
  check (theme in ('teal', 'blue', 'purple', 'pink', 'red', 'orange', 'amber'));
