import { MigrationInterface, QueryRunner } from "typeorm"

export class CreateStudioExport1764900000000 implements MigrationInterface {
    name = "CreateStudioExport1764900000000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_export" (
                "id" SERIAL PRIMARY KEY,
                "design_id" integer NOT NULL,
                "owner_id" integer NOT NULL,
                "status" varchar(20) NOT NULL DEFAULT 'queued',
                "page_count" integer NOT NULL DEFAULT 0,
                "s3_key" varchar NULL,
                "error" text NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_export_design" FOREIGN KEY ("design_id") REFERENCES "studio_design"("id") ON DELETE CASCADE,
                CONSTRAINT "fk_studio_export_owner" FOREIGN KEY ("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE
            )
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_export"`)
    }
}
