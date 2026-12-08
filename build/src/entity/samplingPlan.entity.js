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
exports.SamplingPlan = void 0;
const typeorm_1 = require("typeorm");
const Course_entity_1 = require("./Course.entity");
const User_entity_1 = require("./User.entity");
const SamplingPlanDetail_entity_1 = require("./SamplingPlanDetail.entity");
let SamplingPlan = class SamplingPlan {
};
exports.SamplingPlan = SamplingPlan;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SamplingPlan.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlan.prototype, "planName", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Course_entity_1.Course, (course) => course.samplingPlans, { eager: true }),
    __metadata("design:type", Course_entity_1.Course)
], SamplingPlan.prototype, "course", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { eager: true }),
    __metadata("design:type", User_entity_1.User)
], SamplingPlan.prototype, "iqa", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlan.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ["Pending", "In Progress", "Completed"], default: "Pending" }),
    __metadata("design:type", String)
], SamplingPlan.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    __metadata("design:type", Number)
], SamplingPlan.prototype, "totalLearners", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    __metadata("design:type", Number)
], SamplingPlan.prototype, "totalSampled", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], SamplingPlan.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], SamplingPlan.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SamplingPlanDetail_entity_1.SamplingPlanDetail, (detail) => detail.samplingPlan, { cascade: true }),
    __metadata("design:type", Array)
], SamplingPlan.prototype, "details", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => User_entity_1.User, { eager: true }),
    (0, typeorm_1.JoinTable)({
        name: "sampling_plan_iqas",
        joinColumn: { name: "plan_id", referencedColumnName: "id" },
        inverseJoinColumn: { name: "iqa_id", referencedColumnName: "user_id" },
    }),
    __metadata("design:type", Array)
], SamplingPlan.prototype, "assignedIQAs", void 0);
exports.SamplingPlan = SamplingPlan = __decorate([
    (0, typeorm_1.Entity)()
], SamplingPlan);
//# sourceMappingURL=samplingPlan.entity.js.map