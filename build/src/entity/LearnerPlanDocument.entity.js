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
exports.LearnerPlanDocumentSignature = exports.LearnerPlanDocument = exports.SignatureStatus = exports.SignatureRole = exports.DocumentUploadType = exports.DocumentFileType = exports.DocumentWho = void 0;
const typeorm_1 = require("typeorm");
const LearnerPlan_entity_1 = require("./LearnerPlan.entity");
const Form_entity_1 = require("./Form.entity");
const User_entity_1 = require("./User.entity");
var DocumentWho;
(function (DocumentWho) {
    DocumentWho["AllAim"] = "All Aim";
    DocumentWho["ThisAim"] = "This Aim";
})(DocumentWho || (exports.DocumentWho = DocumentWho = {}));
var DocumentFileType;
(function (DocumentFileType) {
    DocumentFileType["ILPFile"] = "ILP File";
    DocumentFileType["GeneralFiles"] = "General Files";
    DocumentFileType["ReviewFiles"] = "Review Files";
    DocumentFileType["AssessmentFiles"] = "Assessment Files";
})(DocumentFileType || (exports.DocumentFileType = DocumentFileType = {}));
var DocumentUploadType;
(function (DocumentUploadType) {
    DocumentUploadType["FileUpload"] = "File Upload";
    DocumentUploadType["FormSelection"] = "Form Selection";
})(DocumentUploadType || (exports.DocumentUploadType = DocumentUploadType = {}));
var SignatureRole;
(function (SignatureRole) {
    SignatureRole["PrimaryAssessor"] = "Primary Assessor";
    SignatureRole["SecondaryAssessor"] = "Secondary Assessor";
    SignatureRole["Learner"] = "Learner";
    SignatureRole["Employer"] = "Employer";
    SignatureRole["IQA"] = "IQA";
})(SignatureRole || (exports.SignatureRole = SignatureRole = {}));
var SignatureStatus;
(function (SignatureStatus) {
    SignatureStatus["Pending"] = "Pending";
    SignatureStatus["Requested"] = "Requested";
    SignatureStatus["Signed"] = "Signed";
})(SignatureStatus || (exports.SignatureStatus = SignatureStatus = {}));
let LearnerPlanDocument = class LearnerPlanDocument {
};
exports.LearnerPlanDocument = LearnerPlanDocument;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LearnerPlanDocument.prototype, "document_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LearnerPlan_entity_1.LearnerPlan, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'learner_plan_id', referencedColumnName: 'learner_plan_id' }),
    __metadata("design:type", LearnerPlan_entity_1.LearnerPlan)
], LearnerPlanDocument.prototype, "learner_plan", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar' }),
    __metadata("design:type", String)
], LearnerPlanDocument.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], LearnerPlanDocument.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: DocumentWho,
        default: DocumentWho.ThisAim
    }),
    __metadata("design:type", String)
], LearnerPlanDocument.prototype, "who", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: DocumentFileType,
        default: DocumentFileType.GeneralFiles
    }),
    __metadata("design:type", String)
], LearnerPlanDocument.prototype, "file_type", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: DocumentUploadType,
        default: DocumentUploadType.FileUpload
    }),
    __metadata("design:type", String)
], LearnerPlanDocument.prototype, "upload_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    __metadata("design:type", Array)
], LearnerPlanDocument.prototype, "uploaded_files", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Form_entity_1.Form, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'form_id', referencedColumnName: 'id' }),
    __metadata("design:type", Form_entity_1.Form)
], LearnerPlanDocument.prototype, "selected_form", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User),
    (0, typeorm_1.JoinColumn)({ name: 'created_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], LearnerPlanDocument.prototype, "created_by", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => LearnerPlanDocumentSignature, signature => signature.document, { cascade: true }),
    __metadata("design:type", Array)
], LearnerPlanDocument.prototype, "signatures", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlanDocument.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlanDocument.prototype, "updated_at", void 0);
exports.LearnerPlanDocument = LearnerPlanDocument = __decorate([
    (0, typeorm_1.Entity)('learner_plan_document')
], LearnerPlanDocument);
let LearnerPlanDocumentSignature = class LearnerPlanDocumentSignature {
};
exports.LearnerPlanDocumentSignature = LearnerPlanDocumentSignature;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LearnerPlanDocumentSignature.prototype, "signature_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LearnerPlanDocument, document => document.signatures, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'document_id', referencedColumnName: 'document_id' }),
    __metadata("design:type", LearnerPlanDocument)
], LearnerPlanDocumentSignature.prototype, "document", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: SignatureRole
    }),
    __metadata("design:type", String)
], LearnerPlanDocumentSignature.prototype, "role", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true }),
    __metadata("design:type", Boolean)
], LearnerPlanDocumentSignature.prototype, "is_required", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlanDocumentSignature.prototype, "is_signed", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], LearnerPlanDocumentSignature.prototype, "is_requested", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerPlanDocumentSignature.prototype, "signed_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamp', nullable: true }),
    __metadata("design:type", Date)
], LearnerPlanDocumentSignature.prototype, "requested_date", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'signed_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], LearnerPlanDocumentSignature.prototype, "signed_by", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_entity_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'requested_by', referencedColumnName: 'user_id' }),
    __metadata("design:type", User_entity_1.User)
], LearnerPlanDocumentSignature.prototype, "requested_by", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlanDocumentSignature.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], LearnerPlanDocumentSignature.prototype, "updated_at", void 0);
exports.LearnerPlanDocumentSignature = LearnerPlanDocumentSignature = __decorate([
    (0, typeorm_1.Entity)('learner_plan_document_signature')
], LearnerPlanDocumentSignature);
//# sourceMappingURL=LearnerPlanDocument.entity.js.map