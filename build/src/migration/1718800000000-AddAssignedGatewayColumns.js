"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddAssignedGatewayColumns1718800000000 = void 0;
class AddAssignedGatewayColumns1718800000000 {
    constructor() {
        this.name = 'AddAssignedGatewayColumns1718800000000';
    }
    async up(queryRunner) {
        // Add assigned_gateway_id column
        await queryRunner.query(`ALTER TABLE "course" ADD "assigned_gateway_id" integer NULL`);
        // Add assigned_gateway_name column
        await queryRunner.query(`ALTER TABLE "course" ADD "assigned_gateway_name" varchar NULL`);
        // Add checklist column if it doesn't exist
        await queryRunner.query(`ALTER TABLE "course" ADD IF NOT EXISTS "checklist" json NULL DEFAULT '[]'`);
        // Add assigned_standards column if it doesn't exist
        await queryRunner.query(`ALTER TABLE "course" ADD IF NOT EXISTS "assigned_standards" json NULL DEFAULT '[]'`);
    }
    async down(queryRunner) {
        // Drop the columns in reverse order
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "assigned_standards"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "checklist"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN "assigned_gateway_name"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN "assigned_gateway_id"`);
    }
}
exports.AddAssignedGatewayColumns1718800000000 = AddAssignedGatewayColumns1718800000000;
//# sourceMappingURL=1718800000000-AddAssignedGatewayColumns.js.map