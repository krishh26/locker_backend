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
exports.Form = exports.FormAccessRole = exports.FormType = void 0;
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
var FormAccessRole;
(function (FormAccessRole) {
    FormAccessRole["MasterAdmin"] = "Master Admin";
    FormAccessRole["Admin"] = "Admin";
    FormAccessRole["Trainer"] = "Trainer";
    FormAccessRole["IQA"] = "IQA";
    FormAccessRole["EQA"] = "EQA";
    FormAccessRole["Employer"] = "Employer";
    FormAccessRole["Learner"] = "Learner";
})(FormAccessRole || (exports.FormAccessRole = FormAccessRole = {}));
let Form = class Form {
};
exports.Form = Form;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Form.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Form.prototype, "form_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Form.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json' }),
    __metadata("design:type", Object)
], Form.prototype, "form_data", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: FormType, nullable: true }),
    __metadata("design:type", String)
], Form.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], Form.prototype, "access_rights", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], Form.prototype, "enable_complete_function", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], Form.prototype, "completion_roles", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], Form.prototype, "set_request_signature", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], Form.prototype, "email_roles", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Form.prototype, "other_emails", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => User_entity_1.User),
    (0, typeorm_1.JoinTable)(),
    __metadata("design:type", Array)
], Form.prototype, "users", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Form.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Form.prototype, "updated_at", void 0);
exports.Form = Form = __decorate([
    (0, typeorm_1.Entity)('form')
], Form);
//# sourceMappingURL=Form.entity.js.map