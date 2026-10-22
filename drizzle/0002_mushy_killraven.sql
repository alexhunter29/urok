CREATE INDEX `idx_telegram_deliveries_owner_created` ON `telegram_deliveries` (`owner`,`created`);--> statement-breakpoint
CREATE INDEX `idx_telegram_links_owner` ON `telegram_links` (`owner`);