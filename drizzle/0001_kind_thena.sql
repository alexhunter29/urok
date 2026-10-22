CREATE TABLE `telegram_accounts` (
	`owner` text PRIMARY KEY NOT NULL,
	`bot_id` text NOT NULL,
	`username` text NOT NULL,
	`cipher` text NOT NULL,
	`hook` text NOT NULL,
	`secret` text NOT NULL,
	`minutes` integer DEFAULT 60 NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_accounts_bot_id_unique` ON `telegram_accounts` (`bot_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_accounts_hook_unique` ON `telegram_accounts` (`hook`);--> statement-breakpoint
CREATE TABLE `telegram_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`student_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`status` text NOT NULL,
	`created` integer NOT NULL,
	`message_id` text
);
--> statement-breakpoint
CREATE TABLE `telegram_links` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`student_id` text NOT NULL,
	`share_token` text NOT NULL,
	`code` text,
	`expires` integer NOT NULL,
	`chat_id` text,
	`active` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_links_code_unique` ON `telegram_links` (`code`);