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
exports.Session = exports.AttendedStatus = exports.SessionType = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Learner_entity_1 = require("./Learner.entity");
var SessionType;
(function (SessionType) {
    SessionType["General"] = "General";
    SessionType["Induction"] = "Induction";
    SessionType["FormalReview"] = "Formal Review";
    SessionType["Telephone"] = "Telephone";
    SessionType["ExitSession"] = "Exit Session";
    SessionType["OutOftheWorkplace"] = "Out Of the Workplace";
    SessionType["TestsOrExams"] = "Tests/Exams";
    SessionType["LearnerSupport"] = "Learner Support";
    SessionType["InitialSession"] = "Initial Session";
    SessionType["GatewayReady"] = "Gateway Ready";
    SessionType["EPA"] = "EPA";
    SessionType["Furloughed"] = "Furloughed";
})(SessionType || (exports.SessionType = SessionType = {}));
var AttendedStatus;
(function (AttendedStatus) {
    AttendedStatus["NotSet"] = "Not Set";
    AttendedStatus["Attended"] = "Attended";
    AttendedStatus["Cancelled"] = "Cancelled";
    AttendedStatus["CancelledbyAssessor"] = "Cancelled by Assessor";
    AttendedStatus["CancelledbyLearner"] = "Cancelled by Learner";
    AttendedStatus["CancelledbyEmployer"] = "Cancelled by Employer";
    AttendedStatus["LearnerLate"] = "Learner Late";
    AttendedStatus["AssessorLate"] = "Assessor Late";
    AttendedStatus["LearnernotAttended"] = "Learner not Attended";
})(AttendedStatus || (exports.AttendedStatus = AttendedStatus = {}));
let Session = class Session {
};
exports.Session = Session;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Session.prototype, "session_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'trainer_id', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], Session.prototype, "trainer_id", void 0);
__decorate([
    (0, typeorm_1.ManyToMany)(() => Learner_entity_1.Learner),
    (0, typeorm_1.JoinTable)({
        name: 'session_learners',
        joinColumn: {
            name: 'session_id',
            referencedColumnName: 'session_id',
        },
        inverseJoinColumn: {
            name: 'learner_id',
            referencedColumnName: 'learner_id',
        },
    }),
    __metadata("design:type", Array)
], Session.prototype, "learners", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Session.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], Session.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Session.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp' }),
    __metadata("design:type", Date)
], Session.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    __metadata("design:type", String)
], Session.prototype, "Duration", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SessionType,
        default: SessionType.InitialSession
    }),
    __metadata("design:type", String)
], Session.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: AttendedStatus,
        nullable: true,
    }),
    __metadata("design:type", String)
], Session.prototype, "Attended", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Session.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Session.prototype, "updated_at", void 0);
exports.Session = Session = __decorate([
    (0, typeorm_1.Entity)('session')
], Session);
//# sourceMappingURL=Session.entity.js.map