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
exports.AssignmentPCReview = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const AssignmentMapping_entity_1 = require("./AssignmentMapping.entity");
let AssignmentPCReview = class AssignmentPCReview {
};
exports.AssignmentPCReview = AssignmentPCReview;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], AssignmentPCReview.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => AssignmentMapping_entity_1.AssignmentMapping, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'mapping_id' }),
    __metadata("design:type", AssignmentMapping_entity_1.AssignmentMapping)
], AssignmentPCReview.prototype, "mapping", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], AssignmentPCReview.prototype, "unit_code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], AssignmentPCReview.prototype, "pc_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], AssignmentPCReview.prototype, "signed_off", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'signed_by' }),
    __metadata("design:type", User_entity_1.User)
], AssignmentPCReview.prototype, "signed_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], AssignmentPCReview.prototype, "signed_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], AssignmentPCReview.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], AssignmentPCReview.prototype, "updated_at", void 0);
exports.AssignmentPCReview = AssignmentPCReview = __decorate([
    (0, typeorm_1.Entity)('assignment_pc_review')
], AssignmentPCReview);
//# sourceMappingURL=AssignmentPCReview.entity.js.map