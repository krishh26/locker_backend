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
exports.IQAQuestion = exports.IQAQuestionType = void 0;
const typeorm_1 = require("typeorm");
var IQAQuestionType;
(function (IQAQuestionType) {
    IQAQuestionType["OBSERVE_ASSESSOR"] = "Observe Assessor";
    IQAQuestionType["LEARNER_INTERVIEW"] = "Learner Interview";
    IQAQuestionType["EMPLOYER_INTERVIEW"] = "Employer Interview";
    IQAQuestionType["FINAL_CHECK"] = "Final Check";
})(IQAQuestionType || (exports.IQAQuestionType = IQAQuestionType = {}));
let IQAQuestion = class IQAQuestion {
};
exports.IQAQuestion = IQAQuestion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], IQAQuestion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], IQAQuestion.prototype, "question", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: IQAQuestionType
    }),
    __metadata("design:type", String)
], IQAQuestion.prototype, "questionType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], IQAQuestion.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], IQAQuestion.prototype, "order", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], IQAQuestion.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], IQAQuestion.prototype, "updatedBy", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], IQAQuestion.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], IQAQuestion.prototype, "updatedAt", void 0);
exports.IQAQuestion = IQAQuestion = __decorate([
    (0, typeorm_1.Entity)('iqa_questions')
], IQAQuestion);
//# sourceMappingURL=IQAQuestion.entity.js.map