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
exports.UserCourse = void 0;
const typeorm_1 = require("typeorm");
const Learner_entity_1 = require("./Learner.entity");
const User_entity_1 = require("./User.entity");
const constants_1 = require("../util/constants");
let UserCourse = class UserCourse {
};
exports.UserCourse = UserCourse;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], UserCourse.prototype, "user_course_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Learner_entity_1.Learner),
    (0, typeorm_1.JoinColumn)({ name: 'learner_id', referencedColumnName: 'learner_id' }),
    __metadata("design:type", Learner_entity_1.Learner)
], UserCourse.prototype, "learner_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'trainer_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCourse.prototype, "trainer_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'IQA_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCourse.prototype, "IQA_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'LIQA_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCourse.prototype, "LIQA_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'EQA_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCourse.prototype, "EQA_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'employer_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], UserCourse.prototype, "employer_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: false }),
    __metadata("design:type", Object)
], UserCourse.prototype, "course", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], UserCourse.prototype, "start_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], UserCourse.prototype, "end_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], UserCourse.prototype, "predicted_grade", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], UserCourse.prototype, "final_grade", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: constants_1.CourseStatus,
        default: constants_1.CourseStatus.AwaitingInduction
    }),
    __metadata("design:type", String)
], UserCourse.prototype, "course_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", Date)
], UserCourse.prototype, "bil_return_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], UserCourse.prototype, "bil_return_reminder_sent_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', nullable: true }),
    __metadata("design:type", Boolean)
], UserCourse.prototype, "is_main_course", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], UserCourse.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], UserCourse.prototype, "updated_at", void 0);
exports.UserCourse = UserCourse = __decorate([
    (0, typeorm_1.Entity)('user_course')
], UserCourse);
//# sourceMappingURL=UserCourse.entity.js.map