# Telegram integration

Implemented: per-teacher bot setup, getMe validation, existing webhook ownership check, AES-GCM encrypted token in D1, secret-authenticated webhook, 15-minute single-use student pairing, /stop and portal unsubscribe, owner-only manual reminder run, delivery log and atomic insert-based duplicate prevention. Revoking a student share link invalidates the previous subscription for sending.

Teacher: My profile → Telegram → enter a dedicated BotFather token. Student: personal page → Connect Telegram → open bot and press Start → check connection. Manual reminder run sends to opted-in students whose planned lesson starts within the configured interval (30/60/120/1440 minutes), excluding past lessons. At most 20 send attempts per run; repeat to process another batch. Only date, time, duration and meeting URL are sent; no financial data.

Delivery status `sent` means Telegram accepted the message, not that it was read. `sending` or `uncertain` is not automatically retried: after a network timeout it is impossible to prove that Telegram did not receive the first request. A moved lesson has a new date/time deduplication key.

Runtime secret TELEGRAM_ENCRYPTION_KEY is a 32-byte base64 key provisioned through Sites. Never place real keys or bot tokens in source. Preserve the key when redeploying: replacing it without re-encrypting records breaks access to existing bot tokens.

Automatic scheduling is NOT provisioned. POST /api/telegram/run is disabled unless TELEGRAM_RUN_KEY exists, and requires Authorization: Bearer with that secret. A separately provisioned scheduler would call this endpoint periodically. Do not turn the UI automatic status on until scheduler operation and real delivery have been verified. No scheduler was available in the exposed Sites tools during implementation.

Validation: node --experimental-vm-modules scripts/test-telegram.mjs uses real route/model code, in-memory SQLite with all migrations, and mocked Telegram HTTP. It does not send real messages. TypeScript and production build are checked separately. Real bot delivery and device/browser QA remain unverified until a user configures a bot.

Sources: https://core.telegram.org/bots/api#setwebhook and https://core.telegram.org/bots/features#deep-linking
