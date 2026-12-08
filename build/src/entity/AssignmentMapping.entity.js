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
exports.AssignmentMapping = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Course_entity_1 = require("./Course.entity");
const Assignment_entity_1 = require("./Assignment.entity");
const AssignmentSignature_entity_1 = require("./AssignmentSignature.entity");
let AssignmentMapping = class AssignmentMapping {
};
exports.AssignmentMapping = AssignmentMapping;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], AssignmentMapping.prototype, "mapping_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Assignment_entity_1.Assignment),
    (0, typeorm_1.JoinColumn)({ name: 'assignment_id' }),
    __metadata("design:type", Assignment_entity_1.Assignment)
], AssignmentMapping.prototype, "assignment", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Course_entity_1.Course),
    (0, typeorm_1.JoinColumn)({ name: 'course_id' }),
    __metadata("design:type", Course_entity_1.Course)
], AssignmentMapping.prototype, "course", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => AssignmentSignature_entity_1.AssignmentSignature, (sig) => sig.mapping),
    __metadata("design:type", Array)
], AssignmentMapping.prototype, "signatures", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], AssignmentMapping.prototype, "unit_code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], AssignmentMapping.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], AssignmentMapping.prototype, "sub_unit_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], AssignmentMapping.prototype, "topic_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], AssignmentMapping.prototype, "learnerMap", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], AssignmentMapping.prototype, "trainerMap", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'signed_off', type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], AssignmentMapping.prototype, "signed_off", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 4000, nullable: true }),
    __metadata("design:type", String)
], AssignmentMapping.prototype, "comment", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'comment_updated_by' }),
    __metadata("design:type", User_entity_1.User)
], AssignmentMapping.prototype, "comment_updated_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], AssignmentMapping.prototype, "comment_updated_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], AssignmentMapping.prototype, "created_at", void 0);
exports.AssignmentMapping = AssignmentMapping = __decorate([
    (0, typeorm_1.Entity)('assignment_mapping')
], AssignmentMapping);
//# sourceMappingURL=AssignmentMapping.entity.js.map