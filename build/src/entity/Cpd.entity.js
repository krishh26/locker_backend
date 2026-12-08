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
exports.CPD = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Activity_entity_1 = require("./Activity.entity");
const Evaluation_entity_1 = require("./Evaluation.entity");
const Reflection_entity_1 = require("./Reflection.entity");
let CPD = class CPD {
    toObject() {
        throw new Error('Method not implemented.');
    }
};
exports.CPD = CPD;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], CPD.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], CPD.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], CPD.prototype, "year", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], CPD.prototype, "start_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], CPD.prototype, "end_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], CPD.prototype, "cpd_plan", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: [1, 2, 3, 4, 5] }),
    __metadata("design:type", Number)
], CPD.prototype, "impact_on_you", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: [1, 2, 3, 4, 5] }),
    __metadata("design:type", Number)
], CPD.prototype, "impact_on_colleagues", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: [1, 2, 3, 4, 5] }),
    __metadata("design:type", Number)
], CPD.prototype, "impact_on_managers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: [1, 2, 3, 4, 5] }),
    __metadata("design:type", Number)
], CPD.prototype, "impact_on_organisation", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Activity_entity_1.Activity, activity => activity.cpd, { cascade: true, onDelete: 'CASCADE' }),
    __metadata("design:type", Array)
], CPD.prototype, "activities", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Evaluation_entity_1.Evaluation, evaluation => evaluation.cpd, { cascade: true, onDelete: 'CASCADE' }),
    __metadata("design:type", Array)
], CPD.prototype, "evaluations", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Reflection_entity_1.Reflection, reflection => reflection.cpd, { cascade: true, onDelete: 'CASCADE' }),
    __metadata("design:type", Array)
], CPD.prototype, "reflections", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], CPD.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], CPD.prototype, "updated_at", void 0);
exports.CPD = CPD = __decorate([
    (0, typeorm_1.Entity)('cpd')
], CPD);
//# sourceMappingURL=Cpd.entity.js.map