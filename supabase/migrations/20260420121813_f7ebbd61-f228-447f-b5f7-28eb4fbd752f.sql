DELETE FROM calendar_entries WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM notifications WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM email_logs WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM ride_messages WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM ride_ratings WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM invoice_items WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM wallet_transactions WHERE ride_id IN (SELECT id FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01');
DELETE FROM rides WHERE pickup_time < '2026-04-01' OR pickup_time >= '2026-05-01';