CREATE INDEX "members_directory_visibility_idx" ON "members" USING btree ("show_on_directory","is_publicly_visible","profile_visibility");--> statement-breakpoint
CREATE INDEX "businesses_status_category_idx" ON "businesses" USING btree ("status","category");--> statement-breakpoint
CREATE INDEX "jobs_status_created_at_idx" ON "jobs" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "business_reviews_business_id_status_created_at_idx" ON "business_reviews" USING btree ("business_id","moderation_status","created_at");