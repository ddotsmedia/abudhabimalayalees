CREATE INDEX "user_role_idx" ON "user" USING btree ("role");--> statement-breakpoint
CREATE INDEX "members_uae_area_idx" ON "members" USING btree ("uae_area");--> statement-breakpoint
CREATE INDEX "members_career_level_idx" ON "members" USING btree ("career_level");--> statement-breakpoint
CREATE INDEX "businesses_category_idx" ON "businesses" USING btree ("category");--> statement-breakpoint
CREATE INDEX "businesses_area_idx" ON "businesses" USING btree ("area");--> statement-breakpoint
CREATE INDEX "businesses_verification_status_idx" ON "businesses" USING btree ("verification_status");--> statement-breakpoint
CREATE INDEX "classifieds_status_idx" ON "classifieds" USING btree ("status");--> statement-breakpoint
CREATE INDEX "classifieds_uae_area_idx" ON "classifieds" USING btree ("uae_area");--> statement-breakpoint
CREATE INDEX "classifieds_price_idx" ON "classifieds" USING btree ("price");--> statement-breakpoint
CREATE INDEX "classifieds_condition_idx" ON "classifieds" USING btree ("condition");--> statement-breakpoint
CREATE INDEX "classifieds_category_idx" ON "classifieds" USING btree ("category");--> statement-breakpoint
CREATE INDEX "classifieds_poster_id_idx" ON "classifieds" USING btree ("poster_id");--> statement-breakpoint
CREATE INDEX "classified_ratings_listing_id_created_at_idx" ON "classified_ratings" USING btree ("listing_id","created_at");--> statement-breakpoint
CREATE INDEX "conversations_buyer_id_idx" ON "conversations" USING btree ("buyer_id");--> statement-breakpoint
CREATE INDEX "conversations_seller_id_idx" ON "conversations" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "messages_conversation_id_created_at_idx" ON "messages" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "messages_receiver_id_is_read_idx" ON "messages" USING btree ("receiver_id","is_read");