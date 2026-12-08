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
exports.Survey = exports.SurveyBackgroundType = exports.SurveyStatus = void 0;
const typeorm_1 = require("typeorm");
const SurveyQuestion_entity_1 = require("./SurveyQuestion.entity");
const SurveyResponse_entity_1 = require("./SurveyResponse.entity");
var SurveyStatus;
(function (SurveyStatus) {
    SurveyStatus["Draft"] = "Draft";
    SurveyStatus["Published"] = "Published";
    SurveyStatus["Archived"] = "Archived";
})(SurveyStatus || (exports.SurveyStatus = SurveyStatus = {}));
var SurveyBackgroundType;
(function (SurveyBackgroundType) {
    SurveyBackgroundType["Gradient"] = "gradient";
    SurveyBackgroundType["Image"] = "image";
})(SurveyBackgroundType || (exports.SurveyBackgroundType = SurveyBackgroundType = {}));
let Survey = class Survey {
};
exports.Survey = Survey;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], Survey.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], Survey.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Survey.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: SurveyStatus, default: SurveyStatus.Draft }),
    __metadata("design:type", String)
], Survey.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SurveyBackgroundType,
        nullable: true,
        name: 'background_type',
    }),
    __metadata("design:type", String)
], Survey.prototype, "backgroundType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'background_value' }),
    __metadata("design:type", String)
], Survey.prototype, "backgroundValue", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'user_id' }),
    __metadata("design:type", String)
], Survey.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 255,
        nullable: true,
        name: 'organization_id',
    }),
    __metadata("design:type", String)
], Survey.prototype, "organizationId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'template_key' }),
    __metadata("design:type", String)
], Survey.prototype, "templateKey", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Survey.prototype, "expirationDate", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', name: 'created_at', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Survey.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({
        type: 'timestamp',
        name: 'updated_at',
        default: () => 'CURRENT_TIMESTAMP',
        onUpdate: 'CURRENT_TIMESTAMP',
    }),
    __metadata("design:type", Date)
], Survey.prototype, "updatedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SurveyQuestion_entity_1.SurveyQuestion, (question) => question.survey, { cascade: true }),
    __metadata("design:type", Array)
], Survey.prototype, "questions", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => SurveyResponse_entity_1.SurveyResponse, (response) => response.survey, { cascade: true }),
    __metadata("design:type", Array)
], Survey.prototype, "responses", void 0);
exports.Survey = Survey = __decorate([
    (0, typeorm_1.Entity)('surveys')
], Survey);
//# sourceMappingURL=Survey.entity.js.map