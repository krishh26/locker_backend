"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrganisationCourseExclusion = exports.getOrganisationCourseExclusionMap = void 0;
const typeorm_1 = require("typeorm");
const data_source_1 = require("../data-source");
const OrganisationCourseExclusion_entity_1 = require("../entity/OrganisationCourseExclusion.entity");
async function getOrganisationCourseExclusionMap(organisation_id, courseIds) {
    if (!organisation_id || !courseIds.length) {
        return new Map();
    }
    const repo = data_source_1.AppDataSource.getRepository(OrganisationCourseExclusion_entity_1.OrganisationCourseExclusion);
    const exclusions = await repo.find({
        where: {
            organisation_id,
            course_id: (0, typeorm_1.In)(courseIds),
        },
    });
    return new Map(exclusions.map((item) => [item.course_id, item.is_excluded]));
}
exports.getOrganisationCourseExclusionMap = getOrganisationCourseExclusionMap;
async function getOrganisationCourseExclusion(organisation_id, course_id) {
    if (!organisation_id || !course_id) {
        return false;
    }
    const repo = data_source_1.AppDataSource.getRepository(OrganisationCourseExclusion_entity_1.OrganisationCourseExclusion);
    const exclusion = await repo.findOne({
        where: {
            organisation_id,
            course_id,
        },
    });
    return exclusion?.is_excluded ?? false;
}
exports.getOrganisationCourseExclusion = getOrganisationCourseExclusion;
//# sourceMappingURL=organisationCourseExclusion.js.map