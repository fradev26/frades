
- Chiron payload building/classification lives in supabase/functions/_shared/chiron (pure, Deno-tested); why: one source of truth for legacy, outbox and acceptance senders.
- Legacy Chiron sender is gated by trigger WHEN chiron_legacy_sender_enabled(); why: migration tool cannot touch Vault-reading notify_chiron_ride().
