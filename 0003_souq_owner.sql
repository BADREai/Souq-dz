-- owner controls: verified sellers and rejection notes
alter table profiles add column if not exists verified boolean not null default false;
alter table listings add column if not exists reject_reason text not null default '';
