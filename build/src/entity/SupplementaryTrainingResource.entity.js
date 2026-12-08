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
exports.SupplementaryTrainingResource = exports.SupplementaryTrainingResourceType = void 0;
const typeorm_1 = require("typeorm");
var SupplementaryTrainingResourceType;
(function (SupplementaryTrainingResourceType) {
    SupplementaryTrainingResourceType["FILE"] = "FILE";
    SupplementaryTrainingResourceType["URL"] = "URL";
})(SupplementaryTrainingResourceType || (exports.SupplementaryTrainingResourceType = SupplementaryTrainingResourceType = {}));
let SupplementaryTrainingResource = class SupplementaryTrainingResource {
};
exports.SupplementaryTrainingResource = SupplementaryTrainingResource;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SupplementaryTrainingResource.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "resource_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], SupplementaryTrainingResource.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "createdBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "updatedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SupplementaryTrainingResourceType
    }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "resourceType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SupplementaryTrainingResource.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: 'organisation_id', type: 'int', nullable: true }),
    __metadata("design:type", Number)
], SupplementaryTrainingResource.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SupplementaryTrainingResource.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SupplementaryTrainingResource.prototype, "updatedAt", void 0);
exports.SupplementaryTrainingResource = SupplementaryTrainingResource = __decorate([
    (0, typeorm_1.Entity)('supplementary_training_resource')
], SupplementaryTrainingResource);
//# sourceMappingURL=SupplementaryTrainingResource.entity.js.map