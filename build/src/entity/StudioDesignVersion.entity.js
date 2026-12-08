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
exports.StudioDesignVersion = void 0;
const typeorm_1 = require("typeorm");
const StudioDesign_entity_1 = require("./StudioDesign.entity");
let StudioDesignVersion = class StudioDesignVersion {
};
exports.StudioDesignVersion = StudioDesignVersion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], StudioDesignVersion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => StudioDesign_entity_1.StudioDesign, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "design_id" }),
    __metadata("design:type", StudioDesign_entity_1.StudioDesign)
], StudioDesignVersion.prototype, "design", void 0);
__decorate([
    (0, typeorm_1.Column)({ name: "design_id" }),
    __metadata("design:type", Number)
], StudioDesignVersion.prototype, "design_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    __metadata("design:type", Number)
], StudioDesignVersion.prototype, "revision", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "varchar", length: 200 }),
    __metadata("design:type", String)
], StudioDesignVersion.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    __metadata("design:type", Object)
], StudioDesignVersion.prototype, "document", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: "created_at", type: "timestamp" }),
    __metadata("design:type", Date)
], StudioDesignVersion.prototype, "created_at", void 0);
exports.StudioDesignVersion = StudioDesignVersion = __decorate([
    (0, typeorm_1.Entity)("studio_design_version")
], StudioDesignVersion);
//# sourceMappingURL=StudioDesignVersion.entity.js.map