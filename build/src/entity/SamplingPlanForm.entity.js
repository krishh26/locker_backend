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
exports.SamplingPlanForm = void 0;
const typeorm_1 = require("typeorm");
const SamplingPlanDetail_entity_1 = require("./SamplingPlanDetail.entity");
const Form_entity_1 = require("./Form.entity");
const User_entity_1 = require("./User.entity");
let SamplingPlanForm = class SamplingPlanForm {
};
exports.SamplingPlanForm = SamplingPlanForm;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SamplingPlanForm.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => SamplingPlanDetail_entity_1.SamplingPlanDetail, (detail) => detail.forms, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "plan_detail_id" }),
    __metadata("design:type", SamplingPlanDetail_entity_1.SamplingPlanDetail)
], SamplingPlanForm.prototype, "plan_detail", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Form_entity_1.Form, { eager: true, onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "form_id" }),
    __metadata("design:type", Form_entity_1.Form)
], SamplingPlanForm.prototype, "form", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: "allocated_by_id", referencedColumnName: "user_id" }),
    __metadata("design:type", User_entity_1.User)
], SamplingPlanForm.prototype, "allocated_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], SamplingPlanForm.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp", nullable: true }),
    __metadata("design:type", Date)
], SamplingPlanForm.prototype, "completed_date", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" }),
    __metadata("design:type", Date)
], SamplingPlanForm.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" }),
    __metadata("design:type", Date)
], SamplingPlanForm.prototype, "updated_at", void 0);
exports.SamplingPlanForm = SamplingPlanForm = __decorate([
    (0, typeorm_1.Entity)("sampling_plan_forms")
], SamplingPlanForm);
//# sourceMappingURL=SamplingPlanForm.entity.js.map