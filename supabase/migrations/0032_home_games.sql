-- 0032: Mr Ken can leave a child's games open at home (outside lesson time), so they can play from the
-- family page. During a lesson (from 30 minutes before to 30 minutes after) the usual break-time lock applies.
-- Off by default, so nothing changes for anyone else.
alter table tutoring.students add column if not exists home_games boolean not null default false;
