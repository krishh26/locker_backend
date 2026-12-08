"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const LearnerUnit_entity_1 = require("../entity/LearnerUnit.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const Course_entity_1 = require("../entity/Course.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const unitCompletion_1 = require("../util/unitCompletion");
const organisationFilter_1 = require("../util/organisationFilter");
const AssignmentMapping_entity_1 = require("../entity/AssignmentMapping.entity");
class LearnerUnitController {
    async saveSelectedUnits(req, res) {
        try {
            const { learner_id, course_id, unit_ids } = req.body;
            if (!learner_id || !course_id || !Array.isArray(unit_ids)) {
                return res.status(400).json({ message: 'learner_id, course_id and unit_ids array are required', status: false });
            }
            const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const learnerUnitRepository = data_source_1.AppDataSource.getRepository(LearnerUnit_entity_1.LearnerUnit);
            const learnerExists = await learnerRepository.findOne({ where: { learner_id } });
            if (!learnerExists) {
                return res.status(404).json({ message: 'Learner not found', status: false });
            }
            const learnerQb = learnerRepository.createQueryBuilder('learner').where('learner.learner_id = :learner_id', { learner_id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const learner = await learnerQb.getOne();
            if (req.user && !learner) {
                return res.status(403).json({ message: 'You do not have access to this learner', status: false });
            }
            const course = await courseRepository.findOne({ where: { course_id } });
            if (!course) {
                return res.status(404).json({ message: 'Course not found', status: false });
            }
            // Fetch existing learner_unit records for this learner+course
            const existing = await learnerUnitRepository
                .createQueryBuilder('lu')
                .where('lu.learnerIdLearnerId = :learner_id', { learner_id })
                .andWhere('lu.courseCourseId = :course_id', { course_id })
                .getMany();
            const desired = new Set(unit_ids.map(String));
            // Deactivate records not in desired
            const toUpdate = [];
            for (const rec of existing) {
                if (!desired.has(String(rec.unit_id))) {
                    if (rec.active) {
                        rec.active = false;
                        toUpdate.push(rec);
                    }
                }
                else {
                    // Present in desired → ensure active
                    if (!rec.active) {
                        rec.active = true;
                        toUpdate.push(rec);
                    }
                    desired.delete(String(rec.unit_id));
                }
            }
            await learnerUnitRepository.save(toUpdate);
            // Remaining desired units → create
            const newRecords = [];
            for (const unitId of Array.from(desired)) {
                newRecords.push(learnerUnitRepository.create({ learner_id: learner, course: course, unit_id: unitId, active: true }));
            }
            if (newRecords.length) {
                await learnerUnitRepository.save(newRecords);
            }
            return res.status(200).json({ message: 'Learner units updated', status: true });
        }
        catch (error) {
            console.error(error);
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    async getCourseUnits(req, res) {
        try {
            const { course_id } = req.params;
            const courseRepo = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const course = await courseRepo.findOne({
                where: { course_id: Number(course_id) }
            });
            if (!course) {
                return res.status(404).json({
                    status: false,
                    message: 'Course not found'
                });
            }
            return res.status(200).json({
                status: true,
                units: course.units || []
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: error.message
            });
        }
    }
    async getChosenUnits(req, res) {
        try {
            const { learner_id, course_id } = req.params;
            const learnerIdNum = Number(learner_id);
            const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id = :learner_id', { learner_id: learnerIdNum });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const learnerInScope = await learnerQb.getOne();
            if (req.user && !learnerInScope) {
                return res.status(403).json({ status: false, message: 'You do not have access to this learner' });
            }
            const learnerUnitRepo = data_source_1.AppDataSource.getRepository(LearnerUnit_entity_1.LearnerUnit);
            const courseRepo = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const userCourseRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const course = await courseRepo.findOne({
                where: { course_id: Number(course_id) }
            });
            if (!course) {
                return res.status(404).json({
                    status: false,
                    message: 'Course not found'
                });
            }
            const selectedUnits = await learnerUnitRepo
                .createQueryBuilder('lu')
                .where('lu.learnerIdLearnerId = :learner_id', {
                learner_id: learnerIdNum
            })
                .andWhere('lu.courseCourseId = :course_id', {
                course_id: Number(course_id)
            })
                .andWhere('lu.active = true')
                .getMany();
            const selectedSet = new Set(selectedUnits.map(u => String(u.unit_id)));
            // Prefer learner-specific course JSON (contains mapping/progress fields) when available
            const userCourse = await userCourseRepo
                .createQueryBuilder('uc')
                .leftJoinAndSelect('uc.learner_id', 'learner')
                .where('learner.learner_id = :learner_id', { learner_id: learnerIdNum })
                .andWhere(`uc.course->>'course_id' = :course_id`, { course_id: String(course_id) })
                .getOne();
            const courseData = userCourse?.course || course;
            const courseUnits = Array.isArray(courseData?.units) ? courseData.units : [];
            const assignmentMappingRepository = data_source_1.AppDataSource.getRepository(AssignmentMapping_entity_1.AssignmentMapping);
            const learnerRecord = await learnerRepo.findOne({
                where: { learner_id: learnerIdNum },
                relations: ["user_id"]
            });
            const mappings = learnerRecord?.user_id?.user_id
                ? await assignmentMappingRepository
                    .createQueryBuilder("mapping")
                    .leftJoinAndSelect("mapping.assignment", "assignment")
                    .leftJoinAndSelect("mapping.course", "course")
                    .leftJoin("assignment.user", "assignment_user")
                    .where("course.course_id = :course_id", {
                    course_id: Number(course_id)
                })
                    .andWhere("assignment_user.user_id = :user_id", {
                    user_id: learnerRecord.user_id.user_id
                })
                    .select(["mapping", "assignment", "course.course_id"])
                    .getMany()
                : [];
            mappings.forEach((mapping) => {
                const unitIndex = courseUnits.findIndex((u) => String(u.id) === String(mapping.unit_code) ||
                    String(u.unit_ref) === String(mapping.unit_code));
                if (unitIndex === -1)
                    return;
                const unit = courseUnits[unitIndex];
                if (!mapping.sub_unit_id && !mapping.topic_id) {
                    unit.evidenceBoxes = unit.evidenceBoxes || [];
                    unit.evidenceBoxes.push({
                        mapping_id: mapping.mapping_id,
                        assignment_id: mapping.assignment.assignment_id,
                        learnerMap: mapping.learnerMap,
                        trainerMap: mapping.trainerMap,
                        sub_unit_id: null,
                        topic_id: null,
                    });
                }
                else if (mapping.sub_unit_id && !mapping.topic_id) {
                    unit.subUnit = unit.subUnit || [];
                    const subIndex = unit.subUnit.findIndex((s) => String(s.id) === String(mapping.sub_unit_id));
                    if (subIndex === -1)
                        return;
                    const sub = unit.subUnit[subIndex];
                    sub.evidenceBoxes = sub.evidenceBoxes || [];
                    sub.evidenceBoxes.push({
                        mapping_id: mapping.mapping_id,
                        assignment_id: mapping.assignment.assignment_id,
                        learnerMap: mapping.learnerMap,
                        trainerMap: mapping.trainerMap,
                        sub_unit_id: mapping.sub_unit_id,
                        topic_id: null,
                    });
                    const hasLearner = sub.evidenceBoxes.some((e) => e.learnerMap);
                    const hasTrainer = sub.evidenceBoxes.some((e) => e.trainerMap);
                    sub.learnerMap = hasLearner;
                    sub.trainerMap = hasTrainer;
                    unit.subUnit[subIndex] = sub;
                }
                else if (mapping.sub_unit_id && mapping.topic_id) {
                    unit.subUnit = unit.subUnit || [];
                    const subIndex = unit.subUnit.findIndex((s) => String(s.id) === String(mapping.sub_unit_id));
                    if (subIndex === -1)
                        return;
                    const sub = unit.subUnit[subIndex];
                    sub.evidenceBoxes = sub.evidenceBoxes || [];
                    if (sub.topics && Array.isArray(sub.topics)) {
                        const topicIndex = sub.topics.findIndex((t) => String(t.id) === String(mapping.topic_id));
                        if (topicIndex !== -1) {
                            const topic = sub.topics[topicIndex];
                            topic.evidenceBoxes = topic.evidenceBoxes || [];
                            topic.evidenceBoxes.push({
                                mapping_id: mapping.mapping_id,
                                assignment_id: mapping.assignment.assignment_id,
                                learnerMap: mapping.learnerMap,
                                trainerMap: mapping.trainerMap,
                                sub_unit_id: mapping.sub_unit_id,
                                topic_id: mapping.topic_id,
                            });
                            sub.topics[topicIndex] = topic;
                        }
                    }
                    else {
                        sub.evidenceBoxes.push({
                            mapping_id: mapping.mapping_id,
                            assignment_id: mapping.assignment.assignment_id,
                            learnerMap: mapping.learnerMap,
                            trainerMap: mapping.trainerMap,
                            sub_unit_id: mapping.sub_unit_id,
                            topic_id: mapping.topic_id,
                        });
                    }
                    unit.subUnit[subIndex] = sub;
                }
                courseUnits[unitIndex] = unit;
            });
            const computeUnitProgressPercent = (unit) => {
                let total = 0;
                let learnerMapped = 0;
                let trainerMapped = 0;
                const countBox = (box) => {
                    total += 1;
                    if (box?.learnerMap)
                        learnerMapped += 1;
                    if (box?.trainerMap)
                        trainerMapped += 1;
                };
                // Units can be "unit-only" (evidenceBoxes) or have subUnit[].evidenceBoxes
                if (Array.isArray(unit?.evidenceBoxes)) {
                    unit.evidenceBoxes.forEach(countBox);
                }
                if (Array.isArray(unit?.subUnit)) {
                    unit.subUnit.forEach((su) => {
                        if (Array.isArray(su?.evidenceBoxes))
                            su.evidenceBoxes.forEach(countBox);
                        // Also count topic-level evidence boxes for qualification courses
                        if (Array.isArray(su?.topics)) {
                            su.topics.forEach((topic) => {
                                if (Array.isArray(topic?.evidenceBoxes))
                                    topic.evidenceBoxes.forEach(countBox);
                            });
                        }
                    });
                }
                const completion = (0, unitCompletion_1.getUnitCompletionStatus)(unit);
                const learnerPercent = total > 0
                    ? Math.round((learnerMapped / total) * 100)
                    : (completion.learnerDone ? 100 : 0);
                const trainerPercent = total > 0
                    ? Math.round((trainerMapped / total) * 100)
                    : (completion.trainerDone ? 100 : 0);
                return { learnerPercent, trainerPercent, total, learnerMapped, trainerMapped, completion };
            };
            const units = courseUnits
                .filter((unit) => selectedSet.has(String(unit.id || unit.unit_code || unit.unit_ref)))
                .map((unit) => {
                const unitId = unit.id || unit.unit_code || unit.unit_ref;
                const title = unit.title || unit.unit_title || unit.name || '';
                const progress = computeUnitProgressPercent(unit);
                // pass-through fields if present in unit JSON
                const assessed_date = unit.assessed_date ?? unit.assessedDate ?? unit.assessed_at ?? unit.assessedAt ?? unit.assessed ?? null;
                const iqa_sign_off = unit.iqa_sign_off ?? unit.iqaSignOff ?? unit.iqa_signed_off ?? unit.iqaSignedOff ?? null;
                return {
                    ...unit,
                    unit_id: unitId,
                    title,
                    // Progress bars
                    learner_progress_percent: progress.learnerPercent,
                    trainer_progress_percent: progress.trainerPercent,
                    // Completion flags
                    learner_done: progress.completion.learnerDone,
                    trainer_done: progress.completion.trainerDone,
                    fully_completed: progress.completion.fullyCompleted,
                    partially_completed: progress.completion.partiallyCompleted,
                    assessed_date,
                    iqa_sign_off,
                };
            });
            return res.status(200).json({
                status: true,
                units
            });
        }
        catch (error) {
            return res.status(500).json({
                status: false,
                message: error.message
            });
        }
    }
}
exports.default = LearnerUnitController;
//# sourceMappingURL=LearnerUnitController.js.map