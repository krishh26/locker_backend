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
exports.AssignmentReview = exports.ReviewRole = void 0;
const typeorm_1 = require("typeorm");
const SamplingPlanDetail_entity_1 = require("./SamplingPlanDetail.entity");
const User_entity_1 = require("./User.entity");
const AssignmentMapping_entity_1 = require("./AssignmentMapping.entity");
var ReviewRole;
(function (ReviewRole) {
    ReviewRole["Learner"] = "Learner";
    ReviewRole["Trainer"] = "Trainer";
    ReviewRole["Admin"] = "Admin";
    ReviewRole["Employer"] = "Employer";
    ReviewRole["IQA"] = "IQA";
    ReviewRole["EQA"] = "EQA";
})(ReviewRole || (exports.ReviewRole = ReviewRole = {}));
let AssignmentReview = class AssignmentReview {
};
exports.AssignmentReview = AssignmentReview;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], AssignmentReview.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => AssignmentMapping_entity_1.AssignmentMapping, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'mapping_id' }),
    __metadata("design:type", AssignmentMapping_entity_1.AssignmentMapping)
], AssignmentReview.prototype, "mapping", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => SamplingPlanDetail_entity_1.SamplingPlanDetail, (d) => d.assignmentReviews, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'sampling_plan_detail_id' }),
    __metadata("design:type", SamplingPlanDetail_entity_1.SamplingPlanDetail)
], AssignmentReview.prototype, "plan_detail", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: ReviewRole }),
    __metadata("design:type", String)
], AssignmentReview.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], AssignmentReview.prototype, "completed", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'signed_off_by' }),
    __metadata("design:type", User_entity_1.User)
], AssignmentReview.prototype, "signed_off_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], AssignmentReview.prototype, "signed_off_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true }),
    __metadata("design:type", String)
], AssignmentReview.prototype, "comment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], AssignmentReview.prototype, "file", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], AssignmentReview.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], AssignmentReview.prototype, "updated_at", void 0);
exports.AssignmentReview = AssignmentReview = __decorate([
    (0, typeorm_1.Entity)('assignment_review')
], AssignmentReview);
//# sourceMappingURL=AssignmentReview.entity.js.map