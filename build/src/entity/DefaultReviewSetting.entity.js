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
exports.DefaultReviewSetting = void 0;
const typeorm_1 = require("typeorm");
let DefaultReviewSetting = class DefaultReviewSetting {
};
exports.DefaultReviewSetting = DefaultReviewSetting;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], DefaultReviewSetting.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: false }),
    __metadata("design:type", Number)
], DefaultReviewSetting.prototype, "noReviewWeeks", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: false }),
    __metadata("design:type", Number)
], DefaultReviewSetting.prototype, "noInductionWeeks", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], DefaultReviewSetting.prototype, "requireFileUpload", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'organisation_id', type: 'int', nullable: true }),
    __metadata("design:type", Number)
], DefaultReviewSetting.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], DefaultReviewSetting.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], DefaultReviewSetting.prototype, "updatedAt", void 0);
exports.DefaultReviewSetting = DefaultReviewSetting = __decorate([
    (0, typeorm_1.Entity)('default_review_settings')
], DefaultReviewSetting);
//# sourceMappingURL=DefaultReviewSetting.entity.js.map