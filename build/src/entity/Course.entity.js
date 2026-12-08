"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Course = void 0;
const typeorm_1 = require("typeorm");
const Resource_entity_1 = require("./Resource.entity");
const constants_1 = require("../util/constants");
const samplingPlan_entity_1 = require("./samplingPlan.entity");
const Organisation_entity_1 = require("./Organisation.entity");
let Course = class Course {
};
exports.Course = Course;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Course.prototype, "course_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id', referencedColumnName: 'id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], Course.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], Course.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Course.prototype, "course_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Course.prototype, "course_code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "level", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "sector", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "recommended_minimum_age", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "total_credits", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "operational_start_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "guided_learning_hours", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true
    }),
    __metadata("design:type", String)
], Course.prototype, "brand_guidelines", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "overall_grading_type", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: constants_1.CourseType,
        nullable: true,
        default: null,
    }),
    __metadata("design:type", String)
], Course.prototype, "course_type", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: constants_1.CourseCoretype,
        nullable: true,
        default: null
    }),
    __metadata("design:type", String)
], Course.prototype, "course_core_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], Course.prototype, "units", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', nullable: true }),
    __metadata("design:type", Number)
], Course.prototype, "assigned_gateway_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "assigned_gateway_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true, default: '[]' }),
    __metadata("design:type", Array)
], Course.prototype, "checklist", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true, default: '[]' }),
    __metadata("design:type", Array)
], Course.prototype, "assigned_standards", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Resource_entity_1.Resource, resource => resource.course_id, { cascade: true, onDelete: 'CASCADE' }),
    __metadata("design:type", Array)
], Course.prototype, "resources", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "awarding_body", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true, default: '[]' }),
    __metadata("design:type", Array)
], Course.prototype, "questions", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => samplingPlan_entity_1.SamplingPlan, (plan) => plan.course),
    __metadata("design:type", Array)
], Course.prototype, "samplingPlans", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], Course.prototype, "exclude_from_otj", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], Course.prototype, "active", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "duration_value", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "duration_period", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], Course.prototype, "included_in_off_the_job", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "assessment_plan_link", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Course.prototype, "two_page_standard_link", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], Course.prototype, "parent_course_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Course.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Course.prototype, "updated_at", void 0);
exports.Course = Course = __decorate([
    (0, typeorm_1.Entity)('course')
], Course);
//# sourceMappingURL=Course.entity.js.map