CREATE TABLE `guardian_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`owner` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guardian_accounts_email_unique` ON `guardian_accounts` (`email`);--> statement-breakpoint
CREATE INDEX `idx_guardian_accounts_owner` ON `guardian_accounts` (`owner`);--> statement-breakpoint
CREATE TABLE `guardian_invites` (
	`id` text PRIMARY KEY NOT NULL,
	`token_hash` text NOT NULL,
	`owner` text NOT NULL,
	`student_id` text NOT NULL,
	`status` text NOT NULL,
	`expires` integer NOT NULL,
	`created` integer NOT NULL,
	`accepted_by` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guardian_invites_token_hash_unique` ON `guardian_invites` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_guardian_invites_owner_student` ON `guardian_invites` (`owner`,`student_id`);--> statement-breakpoint
CREATE TABLE `guardian_login_codes` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`code_hash` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`expires` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_guardian_login_codes_email_created` ON `guardian_login_codes` (`email`,`created`);--> statement-breakpoint
CREATE TABLE `guardian_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`guardian_id` text NOT NULL,
	`expires` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_guardian_sessions_guardian` ON `guardian_sessions` (`guardian_id`);--> statement-breakpoint
CREATE TABLE `guardian_students` (
	`id` text PRIMARY KEY NOT NULL,
	`guardian_id` text NOT NULL,
	`owner` text NOT NULL,
	`student_id` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guardian_students_owner_student_unique` ON `guardian_students` (`owner`,`student_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `guardian_students_guardian_student_unique` ON `guardian_students` (`guardian_id`,`owner`,`student_id`);--> statement-breakpoint
CREATE INDEX `idx_guardian_students_guardian` ON `guardian_students` (`guardian_id`);