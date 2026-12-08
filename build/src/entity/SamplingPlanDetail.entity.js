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
exports.SamplingPlanDetail = void 0;
const typeorm_1 = require("typeorm");
const samplingPlan_entity_1 = require("./samplingPlan.entity");
const Learner_entity_1 = require("./Learner.entity");
const User_entity_1 = require("./User.entity");
const SamplingPlanAction_entity_1 = require("./SamplingPlanAction.entity");
const SamplingPlanDocument_entity_1 = require("./SamplingPlanDocument.entity");
const SamplingPlanForm_entity_1 = require("./SamplingPlanForm.entity");
const SamplingPlanQuestion_entity_1 = require("./SamplingPlanQuestion.entity");
const AssignmentReview_entity_1 = require("./AssignmentReview.entity");
let SamplingPlanDetail = class SamplingPlanDetail {
};
exports.SamplingPlanDetail = SamplingPlanDetail;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SamplingPlanDetail.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => samplingPlan_entity_1.SamplingPlan, (plan) => plan.details, { onDelete: "CASCADE" }),
    __metadata("design:type", samplingPlan_entity_1.SamplingPlan)
], SamplingPlanDetail.prototype, "samplingPlan", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Learner_entity_1.Learner, { eager: true }),
    __metadata("design:type", Learner_entity_1.Learner)
], SamplingPlanDetail.prototype, "learner", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { eager: true }),
    __metadata("design:type", User_entity_1.User)
], SamplingPlanDetail.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ["Portfolio", "Final", "ObserveAssessor", "LearnerInterview", "EmployerInterview"] }),
    __metadata("design:type", String)
], SamplingPlanDetail.prototype, "sampleType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ["Planned", "Reviewed", "Closed"], default: "Planned" }),
    __metadata("design:type", String)
], SamplingPlanDetail.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlanDetail.prototype, "outcome", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlanDetail.prototype, "feedback", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp", nullable: true }),
    __metadata("design:type", Date)
], SamplingPlanDetail.prototype, "plannedDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp", nullable: true }),
    __metadata("design:type", Date)
], SamplingPlanDetail.prototype, "completedDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "json", nullable: true }),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "sampledUnits", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "json", nullable: true }),
    __metadata("design:type", Object)
], SamplingPlanDetail.prototype, "assessment_methods", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SamplingPlanAction_entity_1.SamplingPlanAction, (action) => action.plan_detail, { cascade: true }),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "actions", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SamplingPlanDocument_entity_1.SamplingPlanDocument, (doc) => doc.plan_detail, { cascade: true }),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "documents", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SamplingPlanForm_entity_1.SamplingPlanForm, (form) => form.plan_detail, { cascade: true }),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "forms", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SamplingPlanQuestion_entity_1.SamplingPlanQuestion, (q) => q.plan_detail, { cascade: true }),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "questions", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", nullable: true }),
    __metadata("design:type", Boolean)
], SamplingPlanDetail.prototype, "assessor_decision_correct", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "json", nullable: true }),
    __metadata("design:type", Object)
], SamplingPlanDetail.prototype, "iqa_conclusion", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => AssignmentReview_entity_1.AssignmentReview, (r) => r.plan_detail),
    __metadata("design:type", Array)
], SamplingPlanDetail.prototype, "assignmentReviews", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], SamplingPlanDetail.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], SamplingPlanDetail.prototype, "updatedAt", void 0);
exports.SamplingPlanDetail = SamplingPlanDetail = __decorate([
    (0, typeorm_1.Entity)()
], SamplingPlanDetail);
//# sourceMappingURL=SamplingPlanDetail.entity.js.map