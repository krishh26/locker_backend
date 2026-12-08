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
exports.Ticket = exports.TicketStatus = exports.TicketPriority = void 0;
const typeorm_1 = require("typeorm");
const User_entity_1 = require("./User.entity");
const Organisation_entity_1 = require("./Organisation.entity");
const Centre_entity_1 = require("./Centre.entity");
const TicketComment_entity_1 = require("./TicketComment.entity");
const TicketAttachment_entity_1 = require("./TicketAttachment.entity");
var TicketPriority;
(function (TicketPriority) {
    TicketPriority["Low"] = "Low";
    TicketPriority["Medium"] = "Medium";
    TicketPriority["High"] = "High";
    TicketPriority["Urgent"] = "Urgent";
})(TicketPriority || (exports.TicketPriority = TicketPriority = {}));
var TicketStatus;
(function (TicketStatus) {
    TicketStatus["Open"] = "Open";
    TicketStatus["InProgress"] = "InProgress";
    TicketStatus["Resolved"] = "Resolved";
    TicketStatus["Closed"] = "Closed";
})(TicketStatus || (exports.TicketStatus = TicketStatus = {}));
let Ticket = class Ticket {
};
exports.Ticket = Ticket;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], Ticket.prototype, "ticket_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', unique: true }),
    __metadata("design:type", String)
], Ticket.prototype, "ticket_number", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], Ticket.prototype, "title", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], Ticket.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: TicketPriority,
        default: TicketPriority.Medium,
    }),
    __metadata("design:type", String)
], Ticket.prototype, "priority", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: TicketStatus,
        default: TicketStatus.Open,
    }),
    __metadata("design:type", String)
], Ticket.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'raised_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], Ticket.prototype, "raised_by", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id', referencedColumnName: 'id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], Ticket.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], Ticket.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Centre_entity_1.Centre, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'centre_id', referencedColumnName: 'id' }),
    __metadata("design:type", Centre_entity_1.Centre)
], Ticket.prototype, "centre", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], Ticket.prototype, "centre_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'assigned_to', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], Ticket.prototype, "assigned_to", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Ticket.prototype, "due_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Ticket.prototype, "last_activity_at", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Ticket.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], Ticket.prototype, "updated_at", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], Ticket.prototype, "deleted_at", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'deleted_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], Ticket.prototype, "deleted_by", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => TicketComment_entity_1.TicketComment, (comment) => comment.ticket),
    __metadata("design:type", Array)
], Ticket.prototype, "comments", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => TicketAttachment_entity_1.TicketAttachment, (attachment) => attachment.ticket),
    __metadata("design:type", Array)
], Ticket.prototype, "attachments", void 0);
exports.Ticket = Ticket = __decorate([
    (0, typeorm_1.Entity)('ticket'),
    (0, typeorm_1.Index)(['organisation_id']),
    (0, typeorm_1.Index)(['centre_id']),
    (0, typeorm_1.Index)(['status']),
    (0, typeorm_1.Index)(['assigned_to']),
    (0, typeorm_1.Index)(['created_at']),
    (0, typeorm_1.Index)(['raised_by'])
], Ticket);
//# sourceMappingURL=Ticket.entity.js.map