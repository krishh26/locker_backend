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
exports.SurveyAllocation = exports.SurveyAllocationStatus = exports.SurveyAllocationRole = void 0;
const typeorm_1 = require("typeorm");
const Survey_entity_1 = require("./Survey.entity");
const User_entity_1 = require("./User.entity");
var SurveyAllocationRole;
(function (SurveyAllocationRole) {
    SurveyAllocationRole["Learner"] = "learner";
    SurveyAllocationRole["Trainer"] = "trainer";
    SurveyAllocationRole["Employer"] = "employer";
    SurveyAllocationRole["EQA"] = "eqa";
    SurveyAllocationRole["IQA"] = "iqa";
})(SurveyAllocationRole || (exports.SurveyAllocationRole = SurveyAllocationRole = {}));
var SurveyAllocationStatus;
(function (SurveyAllocationStatus) {
    SurveyAllocationStatus["Pending"] = "pending";
    SurveyAllocationStatus["Submitted"] = "submitted";
})(SurveyAllocationStatus || (exports.SurveyAllocationStatus = SurveyAllocationStatus = {}));
let SurveyAllocation = class SurveyAllocation {
};
exports.SurveyAllocation = SurveyAllocation;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SurveyAllocation.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Survey_entity_1.Survey, { nullable: false, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'survey_id' }),
    __metadata("design:type", Survey_entity_1.Survey)
], SurveyAllocation.prototype, "survey", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'survey_id' }),
    __metadata("design:type", String)
], SurveyAllocation.prototype, "surveyId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], SurveyAllocation.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', name: 'user_id' }),
    __metadata("design:type", Number)
], SurveyAllocation.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SurveyAllocationRole,
    }),
    __metadata("design:type", String)
], SurveyAllocation.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SurveyAllocationStatus,
        default: SurveyAllocationStatus.Pending,
    }),
    __metadata("design:type", String)
], SurveyAllocation.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', name: 'assigned_at', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SurveyAllocation.prototype, "assignedAt", void 0);
exports.SurveyAllocation = SurveyAllocation = __decorate([
    (0, typeorm_1.Entity)('survey_allocations'),
    (0, typeorm_1.Unique)(['surveyId', 'userId'])
], SurveyAllocation);
//# sourceMappingURL=SurveyAllocation.entity.js.map