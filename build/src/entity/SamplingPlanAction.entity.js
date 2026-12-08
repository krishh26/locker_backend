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
exports.SamplingPlanAction = exports.ActionStatus = void 0;
const typeorm_1 = require("typeorm");
const SamplingPlanDetail_entity_1 = require("./SamplingPlanDetail.entity");
const User_entity_1 = require("./User.entity");
var ActionStatus;
(function (ActionStatus) {
    ActionStatus["Pending"] = "Pending";
    ActionStatus["InProgress"] = "In Progress";
    ActionStatus["Completed"] = "Completed";
    ActionStatus["Closed"] = "Closed";
})(ActionStatus || (exports.ActionStatus = ActionStatus = {}));
let SamplingPlanAction = class SamplingPlanAction {
};
exports.SamplingPlanAction = SamplingPlanAction;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SamplingPlanAction.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => SamplingPlanDetail_entity_1.SamplingPlanDetail, (detail) => detail.actions, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "plan_detail_id" }),
    __metadata("design:type", SamplingPlanDetail_entity_1.SamplingPlanDetail)
], SamplingPlanAction.prototype, "plan_detail", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "action_with_id", referencedColumnName: "user_id" }),
    __metadata("design:type", User_entity_1.User)
], SamplingPlanAction.prototype, "action_with", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", length: 1000 }),
    __metadata("design:type", String)
], SamplingPlanAction.prototype, "action_required", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "date", nullable: true }),
    __metadata("design:type", Date)
], SamplingPlanAction.prototype, "target_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ActionStatus, default: ActionStatus.Pending }),
    __metadata("design:type", String)
], SamplingPlanAction.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlanAction.prototype, "assessor_feedback", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "created_by_id", referencedColumnName: "user_id" }),
    __metadata("design:type", User_entity_1.User)
], SamplingPlanAction.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" }),
    __metadata("design:type", Date)
], SamplingPlanAction.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" }),
    __metadata("design:type", Date)
], SamplingPlanAction.prototype, "updated_at", void 0);
exports.SamplingPlanAction = SamplingPlanAction = __decorate([
    (0, typeorm_1.Entity)("sampling_plan_actions")
], SamplingPlanAction);
//# sourceMappingURL=SamplingPlanAction.entity.js.map