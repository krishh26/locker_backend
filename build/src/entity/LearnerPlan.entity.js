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
exports.LearnerPlan = exports.LearnerPlanFeedback = exports.SessionFileType = exports.FileType = exports.RepeatFrequency = exports.LearnerPlanAttendedStatus = exports.LearnerPlanType = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Learner_entity_1 = require("./Learner.entity");
const Course_entity_1 = require("./Course.entity");
var LearnerPlanType;
(function (LearnerPlanType) {
    LearnerPlanType["General"] = "General";
    LearnerPlanType["Induction"] = "Induction";
    LearnerPlanType["FormalReview"] = "Formal Review";
    LearnerPlanType["Telephone"] = "Telephone";
    LearnerPlanType["ExitSession"] = "Exit Session";
    LearnerPlanType["OutOftheWorkplace"] = "Out Of the Workplace";
    LearnerPlanType["TestsOrExams"] = "Tests/Exams";
    LearnerPlanType["LearnerSupport"] = "Learner Support";
    LearnerPlanType["InitialSession"] = "Initial Session";
    LearnerPlanType["GatewayReady"] = "Gateway Ready";
    LearnerPlanType["EPA"] = "EPA";
    LearnerPlanType["Furloughed"] = "Furloughed";
})(LearnerPlanType || (exports.LearnerPlanType = LearnerPlanType = {}));
var LearnerPlanAttendedStatus;
(function (LearnerPlanAttendedStatus) {
    LearnerPlanAttendedStatus["NotSet"] = "Not Set";
    LearnerPlanAttendedStatus["Attended"] = "Attended";
    LearnerPlanAttendedStatus["Cancelled"] = "Cancelled";
    LearnerPlanAttendedStatus["CancelledbyAssessor"] = "Cancelled by Trainer";
    LearnerPlanAttendedStatus["CancelledbyEmployer"] = "Cancelled by Employer";
    LearnerPlanAttendedStatus["LearnernotAttended"] = "Learner not Attended";
})(LearnerPlanAttendedStatus || (exports.LearnerPlanAttendedStatus = LearnerPlanAttendedStatus = {}));
var RepeatFrequency;
(function (RepeatFrequency) {
    RepeatFrequency["Daily"] = "Daily";
    RepeatFrequency["Weekly"] = "Weekly";
    RepeatFrequency["Monthly"] = "Monthly";
})(RepeatFrequency || (exports.RepeatFrequency = RepeatFrequency = {}));
var FileType;
(function (FileType) {
    FileType["ILP"] = "ILP";
    FileType["Review"] = "Review";
    FileType["Assessment"] = "Assessment";
    FileType["General"] = "General";
})(FileType || (exports.FileType = FileType = {}));
var SessionFileType;
(function (SessionFileType) {
    SessionFileType["FirstSession"] = "First Session";
    SessionFileType["AllSession"] = "All Sessions";
})(SessionFileType || (exports.SessionFileType = SessionFileType = {}));
var LearnerPlanFeedback;
(function (LearnerPlanFeedback) {
    LearnerPlanFeedback["Good"] = "Good";
    LearnerPlanFeedback["Neutral"] = "Neutral";
    LearnerPlanFeedback["Bad"] = "Bad";
})(LearnerPlanFeedback || (exports.LearnerPlanFeedback = LearnerPlanFeedback = {}));
let LearnerPlan = class LearnerPlan {
};
exports.LearnerPlan = LearnerPlan;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LearnerPlan.prototype, "learner_plan_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'assessor_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], LearnerPlan.prototype, "assessor_id", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => Learner_entity_1.Learner),
    (0, typeorm_1.JoinTable)({
        name: 'learner_plan_learners',
        joinColumn: {
            name: 'learner_plan_id',
            referencedColumnName: 'learner_plan_id',
        },
        inverseJoinColumn: {
            name: 'learner_id',
            referencedColumnName: 'learner_id',
        },
    }),
    __metadata("design:type", Array)
], LearnerPlan.prototype, "learners", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => Course_entity_1.Course),
    (0, typeorm_1.JoinTable)({
        name: 'learner_plan_courses',
        joinColumn: {
            name: 'learner_plan_id',
            referencedColumnName: 'learner_plan_id',
        },
        inverseJoinColumn: {
            name: 'course_id',
            referencedColumnName: 'course_id',
        },
    }),
    __metadata("design:type", Array)
], LearnerPlan.prototype, "courses", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "Duration", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', default: "Initial Session" }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: LearnerPlanAttendedStatus,
        nullable: true,
    }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "Attended", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', default: 0 }),
    __metadata("design:type", Number)
], LearnerPlan.prototype, "numberOfParticipants", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlan.prototype, "repeatSession", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: RepeatFrequency,
        nullable: true
    }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "repeat_frequency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', nullable: true }),
    __metadata("design:type", Number)
], LearnerPlan.prototype, "repeat_every", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlan.prototype, "include_holidays", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlan.prototype, "include_weekends", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "repeat_end_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlan.prototype, "upload_session_files", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: LearnerPlanFeedback,
        nullable: true
    }),
    __metadata("design:type", String)
], LearnerPlan.prototype, "feedback", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], LearnerPlan.prototype, "file_attachments", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], LearnerPlan.prototype, "participant_course_mapping", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlan.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "reminder_email_sent_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "trainer_reminder_email_sent_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlan.prototype, "updated_at", void 0);
exports.LearnerPlan = LearnerPlan = __decorate([
    (0, typeorm_1.Entity)('learner_plan')
], LearnerPlan);
//# sourceMappingURL=LearnerPlan.entity.js.map