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
exports.SessionLearnerAction = exports.ActionWho = exports.ActionStatus = exports.JobType = void 0;
const typeorm_1 = require("typeorm");
const LearnerPlan_entity_1 = require("./LearnerPlan.entity");
const User_entity_1 = require("./User.entity");
var JobType;
(function (JobType) {
    JobType["OnTheJob"] = "On-the-job";
    JobType["OffTheJob"] = "Off-the-job";
    JobType["NotApplicable"] = "Not-applicable";
})(JobType || (exports.JobType = JobType = {}));
var ActionStatus;
(function (ActionStatus) {
    ActionStatus["NotStarted"] = "not started";
    ActionStatus["InProgress"] = "in progress";
    ActionStatus["Completed"] = "completed";
})(ActionStatus || (exports.ActionStatus = ActionStatus = {}));
var ActionWho;
(function (ActionWho) {
    ActionWho["Learner"] = "learner";
    ActionWho["Assessor"] = "assessor";
    ActionWho["Employer"] = "employer";
    ActionWho["SessionLearner"] = "sessionLearner";
})(ActionWho || (exports.ActionWho = ActionWho = {}));
let SessionLearnerAction = class SessionLearnerAction {
};
exports.SessionLearnerAction = SessionLearnerAction;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SessionLearnerAction.prototype, "action_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LearnerPlan_entity_1.LearnerPlan),
    (0, typeorm_1.JoinColumn)({ name: 'learner_plan_id', referencedColumnName: 'learner_plan_id' }),
    __metadata("design:type", LearnerPlan_entity_1.LearnerPlan)
], SessionLearnerAction.prototype, "learner_plan", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "action_name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "action_description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], SessionLearnerAction.prototype, "target_date", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: JobType,
        default: JobType.OnTheJob,
        nullable: true
    }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "job_type", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'added_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], SessionLearnerAction.prototype, "added_by", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], SessionLearnerAction.prototype, "unit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "trainer_feedback", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "learner_feedback", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', nullable: true }),
    __metadata("design:type", Number)
], SessionLearnerAction.prototype, "time_spent", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Object)
], SessionLearnerAction.prototype, "file_attachment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], SessionLearnerAction.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ActionStatus,
        default: ActionStatus.NotStarted,
        nullable: true
    }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "learner_status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ActionStatus,
        default: ActionStatus.NotStarted,
        nullable: true
    }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "trainer_status", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: ActionWho,
        nullable: true
    }),
    __metadata("design:type", String)
], SessionLearnerAction.prototype, "who", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SessionLearnerAction.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SessionLearnerAction.prototype, "updated_at", void 0);
exports.SessionLearnerAction = SessionLearnerAction = __decorate([
    (0, typeorm_1.Entity)('session_learner_action')
], SessionLearnerAction);
//# sourceMappingURL=SessionLearnerAction.entity.js.map