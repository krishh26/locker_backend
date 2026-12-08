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
exports.SurveyQuestion = exports.SurveyQuestionType = void 0;
const typeorm_1 = require("typeorm");
const Survey_entity_1 = require("./Survey.entity");
var SurveyQuestionType;
(function (SurveyQuestionType) {
    SurveyQuestionType["ShortText"] = "short-text";
    SurveyQuestionType["LongText"] = "long-text";
    SurveyQuestionType["MultipleChoice"] = "multiple-choice";
    SurveyQuestionType["Checkbox"] = "checkbox";
    SurveyQuestionType["Rating"] = "rating";
    SurveyQuestionType["Date"] = "date";
    SurveyQuestionType["Likert"] = "likert";
})(SurveyQuestionType || (exports.SurveyQuestionType = SurveyQuestionType = {}));
let SurveyQuestion = class SurveyQuestion {
};
exports.SurveyQuestion = SurveyQuestion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SurveyQuestion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Survey_entity_1.Survey, (survey) => survey.questions, {
        onDelete: 'CASCADE',
    }),
    __metadata("design:type", Survey_entity_1.Survey)
], SurveyQuestion.prototype, "survey", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'survey_id' }),
    __metadata("design:type", String)
], SurveyQuestion.prototype, "surveyId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], SurveyQuestion.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], SurveyQuestion.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: SurveyQuestionType }),
    __metadata("design:type", String)
], SurveyQuestion.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], SurveyQuestion.prototype, "required", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], SurveyQuestion.prototype, "options", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], SurveyQuestion.prototype, "statements", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', name: 'order' }),
    __metadata("design:type", Number)
], SurveyQuestion.prototype, "order", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', name: 'created_at', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SurveyQuestion.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({
        type: 'timestamp',
        name: 'updated_at',
        default: () => 'CURRENT_TIMESTAMP',
        onUpdate: 'CURRENT_TIMESTAMP',
    }),
    __metadata("design:type", Date)
], SurveyQuestion.prototype, "updatedAt", void 0);
exports.SurveyQuestion = SurveyQuestion = __decorate([
    (0, typeorm_1.Entity)('survey_questions')
], SurveyQuestion);
//# sourceMappingURL=SurveyQuestion.entity.js.map