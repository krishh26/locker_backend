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
exports.OrganisationCourseExclusion = void 0;
const typeorm_1 = require("typeorm");
const Organisation_entity_1 = require("./Organisation.entity");
const Course_entity_1 = require("./Course.entity");
let OrganisationCourseExclusion = class OrganisationCourseExclusion {
};
exports.OrganisationCourseExclusion = OrganisationCourseExclusion;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], OrganisationCourseExclusion.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Organisation_entity_1.Organisation, { nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'organisation_id', referencedColumnName: 'id' }),
    __metadata("design:type", Organisation_entity_1.Organisation)
], OrganisationCourseExclusion.prototype, "organisation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], OrganisationCourseExclusion.prototype, "organisation_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Course_entity_1.Course, { nullable: false }),
    (0, typeorm_1.JoinColumn)({ name: 'course_id', referencedColumnName: 'course_id' }),
    __metadata("design:type", Course_entity_1.Course)
], OrganisationCourseExclusion.prototype, "course", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], OrganisationCourseExclusion.prototype, "course_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false }),
    __metadata("design:type", Boolean)
], OrganisationCourseExclusion.prototype, "is_excluded", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], OrganisationCourseExclusion.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', onUpdate: 'CURRENT_TIMESTAMP' }),
    __metadata("design:type", Date)
], OrganisationCourseExclusion.prototype, "updated_at", void 0);
exports.OrganisationCourseExclusion = OrganisationCourseExclusion = __decorate([
    (0, typeorm_1.Entity)('organisation_course_exclusion'),
    (0, typeorm_1.Index)(['organisation_id', 'course_id'], { unique: true })
], OrganisationCourseExclusion);
//# sourceMappingURL=OrganisationCourseExclusion.entity.js.map