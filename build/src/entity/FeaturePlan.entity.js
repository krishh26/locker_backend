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
exports.FeaturePlan = void 0;
const typeorm_1 = require("typeorm");
const Feature_entity_1 = require("./Feature.entity");
const Plan_entity_1 = require("./Plan.entity");
let FeaturePlan = class FeaturePlan {
};
exports.FeaturePlan = FeaturePlan;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], FeaturePlan.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Feature_entity_1.Feature, feature => feature.featurePlans),
    (0, typeorm_1.JoinColumn)({ name: 'feature_id', referencedColumnName: 'id' }),
    __metadata("design:type", Feature_entity_1.Feature)
], FeaturePlan.prototype, "feature", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], FeaturePlan.prototype, "feature_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Plan_entity_1.Plan, plan => plan.featurePlans),
    (0, typeorm_1.JoinColumn)({ name: 'plan_id', referencedColumnName: 'id' }),
    __metadata("design:type", Plan_entity_1.Plan)
], FeaturePlan.prototype, "plan", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], FeaturePlan.prototype, "plan_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Number)
], FeaturePlan.prototype, "limit_value", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], FeaturePlan.prototype, "enabled", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], FeaturePlan.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], FeaturePlan.prototype, "updatedAt", void 0);
exports.FeaturePlan = FeaturePlan = __decorate([
    (0, typeorm_1.Entity)('feature_plans'),
    (0, typeorm_1.Unique)(['feature', 'plan'])
], FeaturePlan);
//# sourceMappingURL=FeaturePlan.entity.js.map