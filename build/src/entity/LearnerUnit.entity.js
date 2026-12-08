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
exports.LearnerUnit = void 0;
const typeorm_1 = require("typeorm");
const Learner_entity_1 = require("./Learner.entity");
const Course_entity_1 = require("./Course.entity");
let LearnerUnit = class LearnerUnit {
};
exports.LearnerUnit = LearnerUnit;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LearnerUnit.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Learner_entity_1.Learner, (learner) => learner.learner_id, { nullable: false }),
    __metadata("design:type", Learner_entity_1.Learner)
], LearnerUnit.prototype, "learner_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Course_entity_1.Course, (course) => course.course_id, { nullable: false }),
    __metadata("design:type", Course_entity_1.Course)
], LearnerUnit.prototype, "course", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], LearnerUnit.prototype, "unit_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], LearnerUnit.prototype, "active", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp with time zone' }),
    __metadata("design:type", Date)
], LearnerUnit.prototype, "created_at", void 0);
exports.LearnerUnit = LearnerUnit = __decorate([
    (0, typeorm_1.Entity)({ name: 'learner_units' })
], LearnerUnit);
//# sourceMappingURL=LearnerUnit.entity.js.map