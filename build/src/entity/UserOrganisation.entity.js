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
exports.UserOrganisation = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Organisation_entity_1 = require("./Organisation.entity");
let UserOrganisation = class UserOrganisation {
};
exports.UserOrganisation = UserOrganisation;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], UserOrganisation.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, user => user.userOrganisations),
    (0, typeorm_1.JoinColumn)({ name: 'user_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserOrganisation.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], UserOrganisation.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation, organisation => organisation.userOrganisations),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id', referencedColumnName: 'id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], UserOrganisation.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], UserOrganisation.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], UserOrganisation.prototype, "assigned_at", void 0);
exports.UserOrganisation = UserOrganisation = __decorate([
    (0, typeorm_1.Entity)('user_organisations'),
    (0, typeorm_1.Unique)(['user', 'organisation'])
], UserOrganisation);
//# sourceMappingURL=UserOrganisation.entity.js.map