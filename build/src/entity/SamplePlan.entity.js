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
exports.SamplePlan = exports.FormType = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
var FormType;
(function (FormType) {
    FormType["ILP"] = "ILP";
    FormType["Review"] = "Review";
    FormType["Enrolment"] = "Enrolment";
    FormType["Survey"] = "Survey";
    FormType["Workbook"] = "Workbook";
    FormType["Test_Exams"] = "Test/Exams";
    FormType["Other"] = "Other";
})(FormType || (exports.FormType = FormType = {}));
let SamplePlan = class SamplePlan {
};
exports.SamplePlan = SamplePlan;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SamplePlan.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SamplePlan.prototype, "form_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SamplePlan.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json' }),
    __metadata("design:type", Object)
], SamplePlan.prototype, "form_data", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: FormType, nullable: true }),
    __metadata("design:type", String)
], SamplePlan.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => User_entity_1.User),
    (0, typeorm_1.JoinTable)(),
    __metadata("design:type", Array)
], SamplePlan.prototype, "users", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SamplePlan.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SamplePlan.prototype, "updated_at", void 0);
exports.SamplePlan = SamplePlan = __decorate([
    (0, typeorm_1.Entity)('samplePlan')
], SamplePlan);
//# sourceMappingURL=SamplePlan.entity.js.map