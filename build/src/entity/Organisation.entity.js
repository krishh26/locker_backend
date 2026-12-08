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
exports.Organisation = exports.OrganisationStatus = void 0;
const typeorm_1 = require("typeorm");
const AccountManagerOrganisation_entity_1 = require("./AccountManagerOrganisation.entity");
const Centre_entity_1 = require("./Centre.entity");
const Subscription_entity_1 = require("./Subscription.entity");
const UserOrganisation_entity_1 = require("./UserOrganisation.entity");
var OrganisationStatus;
(function (OrganisationStatus) {
    OrganisationStatus["Active"] = "active";
    OrganisationStatus["Suspended"] = "suspended";
})(OrganisationStatus || (exports.OrganisationStatus = OrganisationStatus = {}));
let Organisation = class Organisation {
};
exports.Organisation = Organisation;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Organisation.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', unique: true }),
    __metadata("design:type", String)
], Organisation.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Organisation.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: OrganisationStatus,
        default: OrganisationStatus.Active
    }),
    __metadata("design:type", String)
], Organisation.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Centre_entity_1.Centre, centre => centre.organisation),
    __metadata("design:type", Array)
], Organisation.prototype, "centres", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => AccountManagerOrganisation_entity_1.AccountManagerOrganisation, amo => amo.organisation),
    __metadata("design:type", Array)
], Organisation.prototype, "accountManagerOrganisations", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => UserOrganisation_entity_1.UserOrganisation, uo => uo.organisation),
    __metadata("design:type", Array)
], Organisation.prototype, "userOrganisations", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Subscription_entity_1.Subscription, subscription => subscription.organisation),
    __metadata("design:type", Array)
], Organisation.prototype, "subscriptions", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Organisation.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Organisation.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Organisation.prototype, "updatedAt", void 0);
exports.Organisation = Organisation = __decorate([
    (0, typeorm_1.Entity)('organisations')
], Organisation);
//# sourceMappingURL=Organisation.entity.js.map