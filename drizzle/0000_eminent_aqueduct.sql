CREATE TABLE "admin_activity_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"admin_user_id" integer,
	"admin_email" text NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text DEFAULT '',
	"details" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "agricultural_articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"crop_slug" text DEFAULT 'general' NOT NULL,
	"category" text DEFAULT 'Tip' NOT NULL,
	"summary" text NOT NULL,
	"content" text NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text DEFAULT 'New Conversation' NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"crop_slug" text DEFAULT 'general',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversation_id" integer NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"image_data" text DEFAULT '',
	"language" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crop_diseases" (
	"id" serial PRIMARY KEY NOT NULL,
	"crop_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_kn" text DEFAULT '' NOT NULL,
	"name_hi" text DEFAULT '' NOT NULL,
	"is_healthy" boolean DEFAULT false NOT NULL,
	"severity" text DEFAULT 'moderate' NOT NULL,
	"symptoms" text NOT NULL,
	"causes" text NOT NULL,
	"organic_treatment" text NOT NULL,
	"chemical_treatment" text NOT NULL,
	"prevention" text NOT NULL,
	"farming_advice" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "crop_diseases_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "crop_scans" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"requested_crop_slug" text DEFAULT 'auto' NOT NULL,
	"image_data" text NOT NULL,
	"detected_crop_slug" text DEFAULT '',
	"detected_crop_name" text DEFAULT '',
	"disease_id" integer,
	"disease_name" text DEFAULT '',
	"is_healthy" boolean DEFAULT false NOT NULL,
	"confidence" double precision DEFAULT 0 NOT NULL,
	"severity" text DEFAULT 'unknown' NOT NULL,
	"model_version" text DEFAULT 'gemini-helium' NOT NULL,
	"is_low_confidence" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"ai_summary" text DEFAULT '',
	"symptoms" text DEFAULT '',
	"causes" text DEFAULT '',
	"organic_treatment" text DEFAULT '',
	"chemical_treatment" text DEFAULT '',
	"prevention" text DEFAULT '',
	"farming_advice" text DEFAULT '',
	"language" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmer_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"village" text DEFAULT '',
	"district" text DEFAULT 'Bengaluru Rural' NOT NULL,
	"state" text DEFAULT 'Karnataka' NOT NULL,
	"total_land_area" double precision DEFAULT 0 NOT NULL,
	"preferred_unit" text DEFAULT 'acre' NOT NULL,
	"primary_crop_slug" text DEFAULT 'rice',
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "farmer_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "farmer_stories" (
	"id" serial PRIMARY KEY NOT NULL,
	"author_name" text NOT NULL,
	"location" text NOT NULL,
	"crop_slug" text DEFAULT 'general' NOT NULL,
	"quote" text NOT NULL,
	"image_url" text DEFAULT '',
	"is_sample" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farms" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"district" text DEFAULT 'Bengaluru Rural' NOT NULL,
	"land_area" double precision NOT NULL,
	"area_unit" text DEFAULT 'acre' NOT NULL,
	"crop_id" integer NOT NULL,
	"crop_season" text DEFAULT 'Kharif' NOT NULL,
	"planting_date" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "government_schemes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_kn" text DEFAULT '',
	"name_hi" text DEFAULT '',
	"scope" text DEFAULT 'central' NOT NULL,
	"description" text NOT NULL,
	"eligibility" text NOT NULL,
	"benefits" text NOT NULL,
	"required_documents" text NOT NULL,
	"application_procedure" text NOT NULL,
	"official_url" text NOT NULL,
	"last_verified_date" text NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "government_schemes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "market_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"crop_id" integer NOT NULL,
	"mandi_name" text NOT NULL,
	"location" text NOT NULL,
	"district" text NOT NULL,
	"state" text DEFAULT 'Karnataka' NOT NULL,
	"min_price" integer NOT NULL,
	"max_price" integer NOT NULL,
	"modal_price" integer NOT NULL,
	"price_unit" text DEFAULT 'INR / Quintal' NOT NULL,
	"source_type" text DEFAULT 'sample' NOT NULL,
	"price_date" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"target_role" text DEFAULT 'all' NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" text DEFAULT 'info' NOT NULL,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"description" text DEFAULT '',
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "platform_settings_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"uid" text NOT NULL,
	"email" text NOT NULL,
	"full_name" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '',
	"avatar_url" text DEFAULT '',
	"preferred_language" text DEFAULT 'en' NOT NULL,
	"location" text DEFAULT '',
	"district" text DEFAULT 'Bengaluru Rural' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"onboarding_completed" boolean DEFAULT false NOT NULL,
	"password_hash" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_uid_unique" UNIQUE("uid")
);
--> statement-breakpoint
CREATE TABLE "profit_calculations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"crop_id" integer NOT NULL,
	"land_area" double precision NOT NULL,
	"area_unit" text DEFAULT 'acre' NOT NULL,
	"seed_cost" double precision DEFAULT 0 NOT NULL,
	"fertilizer_cost" double precision DEFAULT 0 NOT NULL,
	"pesticide_cost" double precision DEFAULT 0 NOT NULL,
	"labour_cost" double precision DEFAULT 0 NOT NULL,
	"irrigation_cost" double precision DEFAULT 0 NOT NULL,
	"other_cost" double precision DEFAULT 0 NOT NULL,
	"expected_yield" double precision NOT NULL,
	"market_price" double precision NOT NULL,
	"total_investment" double precision NOT NULL,
	"expected_revenue" double precision NOT NULL,
	"net_profit" double precision NOT NULL,
	"roi" double precision DEFAULT 0 NOT NULL,
	"notes" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "provider_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"business_name" text NOT NULL,
	"logo_url" text DEFAULT '',
	"description" text DEFAULT '',
	"address" text DEFAULT '',
	"district" text DEFAULT 'Bengaluru Rural' NOT NULL,
	"phone" text DEFAULT '',
	"email" text DEFAULT '',
	"latitude" double precision DEFAULT 12.9716 NOT NULL,
	"longitude" double precision DEFAULT 77.5946 NOT NULL,
	"working_hours" text DEFAULT '8:00 AM - 7:00 PM',
	"verification_status" text DEFAULT 'pending' NOT NULL,
	"profile_views" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "provider_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "saved_articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"article_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_markets" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"crop_id" integer NOT NULL,
	"mandi_name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saved_schemes" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"scheme_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_kn" text NOT NULL,
	"name_hi" text NOT NULL,
	"icon_name" text DEFAULT 'store' NOT NULL,
	CONSTRAINT "service_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "service_enquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"provider_id" integer NOT NULL,
	"farmer_id" integer NOT NULL,
	"farmer_name" text NOT NULL,
	"farmer_phone" text DEFAULT '',
	"message" text NOT NULL,
	"provider_response" text DEFAULT '',
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_listings" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"service_name" text NOT NULL,
	"description" text NOT NULL,
	"address" text NOT NULL,
	"district" text DEFAULT 'Bengaluru Rural' NOT NULL,
	"contact_number" text NOT NULL,
	"latitude" double precision DEFAULT 12.9716 NOT NULL,
	"longitude" double precision DEFAULT 77.5946 NOT NULL,
	"available_products" text DEFAULT '',
	"pricing_info" text DEFAULT '',
	"working_hours" text DEFAULT '8:00 AM - 7:00 PM',
	"image_url" text DEFAULT '',
	"is_available" boolean DEFAULT true NOT NULL,
	"approval_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"listing_id" integer NOT NULL,
	"farmer_id" integer NOT NULL,
	"farmer_name" text NOT NULL,
	"rating" integer NOT NULL,
	"comment" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "supported_crops" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_kn" text NOT NULL,
	"name_hi" text NOT NULL,
	"scientific_name" text DEFAULT '',
	"description" text NOT NULL,
	"ideal_season" text NOT NULL,
	"soil_type" text NOT NULL,
	"water_requirement" text NOT NULL,
	"temperature_range" text NOT NULL,
	"harvest_days" text NOT NULL,
	"growing_guide" text NOT NULL,
	"image_url" text DEFAULT '',
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "supported_crops_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"role" text DEFAULT 'farmer' NOT NULL,
	"assigned_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_roles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "user_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"token_hash" text NOT NULL,
	"user_id" integer NOT NULL,
	"remember_me" boolean DEFAULT false NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_sessions_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "weather_records" (
	"id" serial PRIMARY KEY NOT NULL,
	"district" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"temperature" double precision NOT NULL,
	"humidity" integer NOT NULL,
	"rain_probability" integer NOT NULL,
	"wind_speed" double precision NOT NULL,
	"condition" text NOT NULL,
	"advisory" text NOT NULL,
	"fetched_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_activity_logs" ADD CONSTRAINT "admin_activity_logs_admin_user_id_profiles_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_conversations" ADD CONSTRAINT "chat_conversations_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_chat_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."chat_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_diseases" ADD CONSTRAINT "crop_diseases_crop_id_supported_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."supported_crops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_scans" ADD CONSTRAINT "crop_scans_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_scans" ADD CONSTRAINT "crop_scans_disease_id_crop_diseases_id_fk" FOREIGN KEY ("disease_id") REFERENCES "public"."crop_diseases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmer_profiles" ADD CONSTRAINT "farmer_profiles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farms" ADD CONSTRAINT "farms_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farms" ADD CONSTRAINT "farms_crop_id_supported_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."supported_crops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_prices" ADD CONSTRAINT "market_prices_crop_id_supported_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."supported_crops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profit_calculations" ADD CONSTRAINT "profit_calculations_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profit_calculations" ADD CONSTRAINT "profit_calculations_crop_id_supported_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."supported_crops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "provider_profiles" ADD CONSTRAINT "provider_profiles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_articles" ADD CONSTRAINT "saved_articles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_articles" ADD CONSTRAINT "saved_articles_article_id_agricultural_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."agricultural_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_markets" ADD CONSTRAINT "saved_markets_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_markets" ADD CONSTRAINT "saved_markets_crop_id_supported_crops_id_fk" FOREIGN KEY ("crop_id") REFERENCES "public"."supported_crops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_schemes" ADD CONSTRAINT "saved_schemes_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_schemes" ADD CONSTRAINT "saved_schemes_scheme_id_government_schemes_id_fk" FOREIGN KEY ("scheme_id") REFERENCES "public"."government_schemes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_listing_id_service_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."service_listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_provider_id_provider_profiles_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_enquiries" ADD CONSTRAINT "service_enquiries_farmer_id_profiles_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_listings" ADD CONSTRAINT "service_listings_provider_id_provider_profiles_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."provider_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_listings" ADD CONSTRAINT "service_listings_category_id_service_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."service_categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_reviews" ADD CONSTRAINT "service_reviews_listing_id_service_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."service_listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_reviews" ADD CONSTRAINT "service_reviews_farmer_id_profiles_id_fk" FOREIGN KEY ("farmer_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "saved_articles_unique_idx" ON "saved_articles" USING btree ("user_id","article_id");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_markets_unique_idx" ON "saved_markets" USING btree ("user_id","crop_id","mandi_name");--> statement-breakpoint
CREATE UNIQUE INDEX "saved_schemes_unique_idx" ON "saved_schemes" USING btree ("user_id","scheme_id");