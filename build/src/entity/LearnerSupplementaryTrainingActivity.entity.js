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
exports.LearnerSupplementaryTrainingActivity = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const SupplementaryTrainingResource_entity_1 = require("./SupplementaryTrainingResource.entity");
let LearnerSupplementaryTrainingActivity = class LearnerSupplementaryTrainingActivity {
};
exports.LearnerSupplementaryTrainingActivity = LearnerSupplementaryTrainingActivity;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LearnerSupplementaryTrainingActivity.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'learner_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], LearnerSupplementaryTrainingActivity.prototype, "learner", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource, { nullable: false, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'resource_id', referencedColumnName: 'id' }),
    __metadata("design:type", SupplementaryTrainingResource_entity_1.SupplementaryTrainingResource)
], LearnerSupplementaryTrainingActivity.prototype, "resource", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerSupplementaryTrainingActivity.prototype, "lastOpenedDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], LearnerSupplementaryTrainingActivity.prototype, "feedback", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerSupplementaryTrainingActivity.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerSupplementaryTrainingActivity.prototype, "updated_at", void 0);
exports.LearnerSupplementaryTrainingActivity = LearnerSupplementaryTrainingActivity = __decorate([
    (0, typeorm_1.Entity)('learner_supplementary_training_activity')
], LearnerSupplementaryTrainingActivity);
//# sourceMappingURL=LearnerSupplementaryTrainingActivity.entity.js.map