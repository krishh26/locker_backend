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
exports.StudioExport = exports.StudioExportStatus = void 0;
const typeorm_1 = require("typeorm");
var StudioExportStatus;
(function (StudioExportStatus) {
    StudioExportStatus["Queued"] = "queued";
    StudioExportStatus["Running"] = "running";
    StudioExportStatus["Ready"] = "ready";
    StudioExportStatus["Failed"] = "failed";
})(StudioExportStatus || (exports.StudioExportStatus = StudioExportStatus = {}));
let StudioExport = class StudioExport {
};
exports.StudioExport = StudioExport;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], StudioExport.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], StudioExport.prototype, "design_id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", Number)
], StudioExport.prototype, "owner_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", length: 20, default: StudioExportStatus.Queued }),
    __metadata("design:type", String)
], StudioExport.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    __metadata("design:type", Number)
], StudioExport.prototype, "page_count", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    __metadata("design:type", String)
], StudioExport.prototype, "s3_key", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], StudioExport.prototype, "error", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: "created_at", type: "timestamp" }),
    __metadata("design:type", Date)
], StudioExport.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ name: "updated_at", type: "timestamp" }),
    __metadata("design:type", Date)
], StudioExport.prototype, "updated_at", void 0);
exports.StudioExport = StudioExport = __decorate([
    (0, typeorm_1.Entity)("studio_export")
], StudioExport);
//# sourceMappingURL=StudioExport.entity.js.map