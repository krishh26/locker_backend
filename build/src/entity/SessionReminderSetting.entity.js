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
exports.SessionReminderSetting = exports.SessionReminderRecipient = void 0;
const typeorm_1 = require("typeorm");
const Organisation_entity_1 = require("./Organisation.entity");
/** Who receives the scheduled reminder email for this interval. */
var SessionReminderRecipient;
(function (SessionReminderRecipient) {
    SessionReminderRecipient["Learner"] = "Learner";
    SessionReminderRecipient["Trainer"] = "Trainer";
})(SessionReminderRecipient || (exports.SessionReminderRecipient = SessionReminderRecipient = {}));
/**
 * Admin-configured reminder intervals for scheduled session-style reminders (per organisation).
 * One row per (organisation, days_before, recipient) so e.g. learner can have 5+1 day and trainer 7 day.
 * Referenced by Session.reminder_setting_id when using a single override.
 */
let SessionReminderSetting = class SessionReminderSetting {
};
exports.SessionReminderSetting = SessionReminderSetting;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], SessionReminderSetting.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id', referencedColumnName: 'id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], SessionReminderSetting.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], SessionReminderSetting.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint' }),
    __metadata("design:type", Number)
], SessionReminderSetting.prototype, "days_before", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, default: SessionReminderRecipient.Learner }),
    __metadata("design:type", String)
], SessionReminderSetting.prototype, "recipient", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', nullable: true }),
    __metadata("design:type", String)
], SessionReminderSetting.prototype, "label", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], SessionReminderSetting.prototype, "is_active", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SessionReminderSetting.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], SessionReminderSetting.prototype, "updated_at", void 0);
exports.SessionReminderSetting = SessionReminderSetting = __decorate([
    (0, typeorm_1.Entity)('session_reminder_setting'),
    (0, typeorm_1.Unique)(['organisation_id', 'days_before', 'recipient']),
    (0, typeorm_1.Index)(['organisation_id'])
], SessionReminderSetting);
//# sourceMappingURL=SessionReminderSetting.entity.js.map