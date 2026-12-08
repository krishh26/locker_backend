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
exports.Centre = exports.CentreStatus = void 0;
const typeorm_1 = require("typeorm");
const Organisation_entity_1 = require("./Organisation.entity");
const UserCentre_entity_1 = require("./UserCentre.entity");
var CentreStatus;
(function (CentreStatus) {
    CentreStatus["Active"] = "active";
    CentreStatus["Suspended"] = "suspended";
})(CentreStatus || (exports.CentreStatus = CentreStatus = {}));
let Centre = class Centre {
};
exports.Centre = Centre;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Centre.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Centre.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation, organisation => organisation.centres),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], Centre.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], Centre.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: CentreStatus,
        default: CentreStatus.Active
    }),
    __metadata("design:type", String)
], Centre.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => UserCentre_entity_1.UserCentre, uc => uc.centre),
    __metadata("design:type", Array)
], Centre.prototype, "userCentres", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Centre.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Centre.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Centre.prototype, "updatedAt", void 0);
exports.Centre = Centre = __decorate([
    (0, typeorm_1.Entity)('centres')
], Centre);
//# sourceMappingURL=Centre.entity.js.map