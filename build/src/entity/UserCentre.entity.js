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
exports.UserCentre = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Centre_entity_1 = require("./Centre.entity");
let UserCentre = class UserCentre {
};
exports.UserCentre = UserCentre;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], UserCentre.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, 'userCentres', { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCentre.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], UserCentre.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Centre_entity_1.Centre, 'userCentres', { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'centre_id' }),
    __metadata("design:type", Centre_entity_1.Centre)
], UserCentre.prototype, "centre", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], UserCentre.prototype, "centre_id", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], UserCentre.prototype, "assigned_at", void 0);
exports.UserCentre = UserCentre = __decorate([
    (0, typeorm_1.Entity)('user_centres'),
    (0, typeorm_1.Unique)(['user_id', 'centre_id'])
], UserCentre);
//# sourceMappingURL=UserCentre.entity.js.map