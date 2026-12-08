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
exports.Support = exports.SupportStatus = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
var SupportStatus;
(function (SupportStatus) {
    SupportStatus["Pending"] = "Pending";
    SupportStatus["InProgress"] = "InProgress";
    SupportStatus["Reject"] = "Reject";
    SupportStatus["Resolve"] = "Resolve";
})(SupportStatus || (exports.SupportStatus = SupportStatus = {}));
let Support = class Support {
};
exports.Support = Support;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Support.prototype, "support_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'request_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], Support.prototype, "request_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Support.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Support.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SupportStatus,
        default: SupportStatus.Pending
    }),
    __metadata("design:type", String)
], Support.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Support.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Support.prototype, "updated_at", void 0);
exports.Support = Support = __decorate([
    (0, typeorm_1.Entity)('support')
], Support);
//# sourceMappingURL=Support.entity.js.map