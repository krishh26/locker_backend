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
exports.AccountManager = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const AccountManagerOrganisation_entity_1 = require("./AccountManagerOrganisation.entity");
let AccountManager = class AccountManager {
};
exports.AccountManager = AccountManager;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], AccountManager.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'user_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], AccountManager.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], AccountManager.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => AccountManagerOrganisation_entity_1.AccountManagerOrganisation, amo => amo.accountManager),
    __metadata("design:type", Array)
], AccountManager.prototype, "accountManagerOrganisations", void 0);
__decorate([
    (0, typeorm_1.DeleteDateColumn)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], AccountManager.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], AccountManager.prototype, "assigned_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], AccountManager.prototype, "updated_at", void 0);
exports.AccountManager = AccountManager = __decorate([
    (0, typeorm_1.Entity)('account_managers')
], AccountManager);
//# sourceMappingURL=AccountManager.entity.js.map