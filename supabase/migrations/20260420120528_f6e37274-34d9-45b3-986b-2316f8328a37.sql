DELETE FROM calendar_entries WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time >= '2026-04-01' AND pickup_time < '2026-05-01');
DELETE FROM notifications WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time >= '2026-04-01' AND pickup_time < '2026-05-01');
DELETE FROM email_logs WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time >= '2026-04-01' AND pickup_time < '2026-05-01');
DELETE FROM rides WHERE pickup_time >= '2026-04-01' AND pickup_time < '2026-05-01';