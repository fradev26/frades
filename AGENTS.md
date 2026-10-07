
- Chiron payload building/classification lives in supabase/functions/_shared/chiron (pure, Deno-tested); why: one source of truth for legacy, outbox and acceptance senders.
- Legacy Chiron sender is gated by trigger WHEN chiron_legacy_sender_enabled(); why: migration tool cannot touch Vault-reading notify_chiron_ride().
- Chiron outbox worker = edge function chiron-dispatch, woken by public.chiron_dispatch_kick() (cron each minute + enqueue in outbox mode); why: kick reads Vault so it lives outside migrations.
- Actual ride data (times/positions/driven km) live on rides.actual_* + ride_track_points; GPS km rule is mirrored in SQL ride_gps_distance_calc and src/lib/gpsDistance.ts; why: Chiron requires driven distance, never estimates.
- Chiron corrections = chiron-dispatch body {correction}, admin-JWT only, always production, logged in chiron_corrections, never touch outbox status; why: Chiron treats a resend for the same ritnummer as an update.
- PWA updates: one registrar src/components/AppUpdater.tsx (virtual:pwa-register, injectRegister null); screens postpone reload via useUpdateBlocker in src/lib/updateBlockers.ts; why: never interrupt a ride or open form.
- In outbox mode send-chiron-ride returns 409; admin retries go through SQL public.chiron_retry_outbox (admin-only) and the frontend never calls send-chiron-ride; why: a second sender path sent stale data (estimated km) past the queue.
- A successful Chiron correction closes its outbox row (sent_with_warnings, CORRECTIE) and writes a success chiron_logs row; why: no other path may resend the same message afterwards.
- Gereden afstand: GPS > geplande route (distance_source 'route', trigger fill_gps_distance_on_complete + app-voorinvulling via src/lib/distanceDecision.ts) > manueel; chiron-dispatch leest enkel actual_distance_km; why: Chiron vereist een afstand en de bron moet op de rit auditeerbaar blijven.
