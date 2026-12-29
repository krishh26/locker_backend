import { MigrationInterface, QueryRunner } from "typeorm"

export class CreateStudioAsset1765100000000 implements MigrationInterface {
    name = "CreateStudioAsset1765100000000"

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "studio_asset" (
                "id" SERIAL PRIMARY KEY,
                "owner_id" integer NOT NULL,
                "filename" varchar(255) NOT NULL,
                "storage_key" varchar(500) NOT NULL,
                "url" varchar(1000) NOT NULL,
                "mime_type" varchar(120) NOT NULL,
                "file_size" integer NOT NULL,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "fk_studio_asset_owner" FOREIGN KEY ("owner_id") REFERENCES "users"("user_id") ON DELETE CASCADE
            )
        `)
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_studio_asset_owner_created"
            ON "studio_asset" ("owner_id", "created_at" DESC)
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "studio_asset"`)
    }
}
