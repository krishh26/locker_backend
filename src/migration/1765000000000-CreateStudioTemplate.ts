import { MigrationInterface, QueryRunner } from "typeorm"

export class CreateStudioTemplate1765000000000 implements MigrationInterface {
    name = "CreateStudioTemplate1765000000000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_template" (
                "id" SERIAL PRIMARY KEY,
                "name" varchar(200) NOT NULL,
                "description" text NULL,
                "category" varchar(100) NOT NULL DEFAULT 'General',
                "tags" jsonb NOT NULL DEFAULT '[]',
                "thumbnail_url" varchar(1000) NULL,
                "cover_url" varchar(1000) NULL,
                "width" integer NOT NULL,
                "height" integer NOT NULL,
                "schema_version" integer NOT NULL DEFAULT 1,
                "document" jsonb NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT 'draft',
                "revision" integer NOT NULL DEFAULT 1,
                "creator_id" integer NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_template_creator"
                    FOREIGN KEY ("creator_id") REFERENCES "users"("user_id") ON DELETE SET NULL
            )
        `)
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_studio_template_status_updated"
            ON "studio_template" ("status", "updated_at" DESC)
        `)
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_studio_template_category"
            ON "studio_template" ("category")
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_studio_template_category"`)
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_studio_template_status_updated"`)
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_template"`)
    }
}
