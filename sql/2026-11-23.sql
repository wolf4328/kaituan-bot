-- 2026-11-23 更新：場次人數上限、可選提前通知、每天 17:30 近期行程
alter table events add column if not exists cap int;
alter table events add column if not exists remind_minutes int;
alter table polls add column if not exists remind_minutes int;
alter table settings add column if not exists digest_message_id text;
alter table settings add column if not exists organizer_role_id text;
-- 已經成團的場次：人數上限改成當初投票 @ 的人數
update events e set cap = cardinality(p.member_ids) from polls p where e.poll_id = p.id and e.cap is null;
notify pgrst, 'reload schema';
