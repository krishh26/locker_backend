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
exports.User = void 0;
const typeorm_1 = require("typeorm");
const constants_1 = require("../util/constants");
const Employer_entity_1 = require("./Employer.entity");
const UserEmployers_entity_1 = require("./UserEmployers.entity");
const UserOrganisation_entity_1 = require("./UserOrganisation.entity");
const UserCentre_entity_1 = require("./UserCentre.entity");
let User = class User {
    toObject() {
        throw new Error('Method not implemented.');
    }
};
exports.User = User;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], User.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], User.prototype, "user_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], User.prototype, "first_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], User.prototype, "last_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', unique: true }),
    __metadata("design:type", String)
], User.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], User.prototype, "password", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], User.prototype, "mobile", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: constants_1.UserRole,
        array: true,
        default: [constants_1.UserRole.Learner]
    }),
    __metadata("design:type", Array)
], User.prototype, "roles", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], User.prototype, "avatar", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], User.prototype, "password_changed", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true, default: '(UTC) Dublin, Edinburgh, Lisbon, London' }),
    __metadata("design:type", String)
], User.prototype, "time_zone", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => Employer_entity_1.Employer, employer => employer.user, { nullable: true }),
    (0, typeorm_1.JoinColumn)(),
    __metadata("design:type", Employer_entity_1.Employer)
], User.prototype, "employer", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: constants_1.UserStatus, default: constants_1.UserStatus.Active }),
    __metadata("design:type", String)
], User.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'line_manager_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User)
], User.prototype, "line_manager", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => UserEmployers_entity_1.UserEmployer, ue => ue.user),
    __metadata("design:type", Array)
], User.prototype, "userEmployers", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => UserOrganisation_entity_1.UserOrganisation, uo => uo.user),
    __metadata("design:type", Array)
], User.prototype, "userOrganisations", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => UserCentre_entity_1.UserCentre, uc => uc.user),
    __metadata("design:type", Array)
], User.prototype, "userCentres", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], User.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], User.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], User.prototype, "updated_at", void 0);
exports.User = User = __decorate([
    (0, typeorm_1.Entity)('users')
], User);
//# sourceMappingURL=User.entity.js.map