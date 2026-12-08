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
exports.UserForm = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Form_entity_1 = require("./Form.entity");
const LearnerPlan_entity_1 = require("./LearnerPlan.entity");
let UserForm = class UserForm {
};
exports.UserForm = UserForm;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], UserForm.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: false, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserForm.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Form_entity_1.Form, { nullable: false, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'form', referencedColumnName: "id" }),
    __metadata("design:type", Form_entity_1.Form)
], UserForm.prototype, "form", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: false }),
    __metadata("design:type", Object)
], UserForm.prototype, "form_data", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], UserForm.prototype, "form_files", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], UserForm.prototype, "is_locked", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], UserForm.prototype, "locked_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'locked_by_user_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserForm.prototype, "locked_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], UserForm.prototype, "unlocked_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'unlocked_by_user_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserForm.prototype, "unlocked_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], UserForm.prototype, "unlock_reason", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LearnerPlan_entity_1.LearnerPlan, { nullable: true, onDelete: 'SET NULL' }),
    (0, typeorm_1.JoinColumn)({ name: 'learner_plan_id', referencedColumnName: 'learner_plan_id' }),
    __metadata("design:type", LearnerPlan_entity_1.LearnerPlan)
], UserForm.prototype, "learner_plan", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], UserForm.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], UserForm.prototype, "updated_at", void 0);
exports.UserForm = UserForm = __decorate([
    (0, typeorm_1.Entity)('userForm')
], UserForm);
//# sourceMappingURL=UserForm.entity.js.map