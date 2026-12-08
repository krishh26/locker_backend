"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Forum_entity_1 = require("../entity/Forum.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const constants_1 = require("../util/constants");
const aws_1 = require("../util/aws");
const Course_entity_1 = require("../entity/Course.entity");
const socket_1 = require("../socket/socket");
const User_entity_1 = require("../entity/User.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class ForumController {
    constructor() {
        this.getCourseUserIds = async (course_id, sender_id, req) => {
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const qb = userCourseRepository.createQueryBuilder('user_course')
                .leftJoin('user_course.learner_id', 'learner')
                .leftJoin('learner.user_id', 'learner_user')
                .leftJoin('user_course.trainer_id', 'trainer')
                .leftJoin('user_course.IQA_id', 'IQA')
                .leftJoin('user_course.LIQA_id', 'LIQA')
                .leftJoin('user_course.EQA_id', 'EQA')
                .leftJoin('user_course.employer_id', 'employer')
                .where('user_course.course->>\'course_id\' = :course_id', { course_id })
                .select([
                'learner_user.user_id',
                'trainer.user_id AS trainer_id',
                'IQA.user_id AS iqa_id',
                'LIQA.user_id AS liqa_id',
                'EQA.user_id AS eqa_id',
                'employer.user_id AS employer_id'
            ]);
            if (req?.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const userCourses = await qb.getRawMany();
            const adminUsers = await userRepository.createQueryBuilder('user')
                .where(':role = ANY(user.roles)', { role: 'Admin' })
                .getMany();
            const uniqueUserIdSet = new Set();
            userCourses.forEach(ids => {
                uniqueUserIdSet.add(ids.learner_user_user_id);
                uniqueUserIdSet.add(ids.trainer_id);
                uniqueUserIdSet.add(ids.iqa_id);
                uniqueUserIdSet.add(ids.liqa_id);
                uniqueUserIdSet.add(ids.eqa_id);
                uniqueUserIdSet.add(ids.employer_id);
            });
            adminUsers.forEach(element => {
                uniqueUserIdSet.add(element.user_id);
            });
            // uniqueUserIdSet.delete(sender_id)
            return Array.from(uniqueUserIdSet).filter(a => a);
        };
        this.sendMessage = this.sendMessage.bind(this);
        this.updateMessage = this.updateMessage.bind(this);
        this.getCourseUserIds = this.getCourseUserIds.bind(this);
    }
    async sendMessage(req, res) {
        try {
            const forumRepository = data_source_1.AppDataSource.getRepository(Forum_entity_1.Forum);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const { course_id, message, sender_id } = req.body;
            if (req.user) {
                const accessQb = userCourseRepository.createQueryBuilder('uc')
                    .innerJoin('uc.learner_id', 'learner')
                    .where("uc.course ->> 'course_id' = :cid", { cid: String(course_id) });
                await (0, organisationFilter_1.applyLearnerScope)(accessQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if ((await accessQb.getCount()) === 0) {
                    return res.status(403).json({
                        message: 'You do not have access to this course',
                        status: false,
                    });
                }
            }
            let file;
            if (req.file) {
                file = await (0, aws_1.uploadToS3)(req.file, "Forum");
            }
            let forum = forumRepository.create({ sender: sender_id, course: course_id, message, file });
            forum = await forumRepository.save(forum);
            const uniqueUserIdArray = await this.getCourseUserIds(course_id, sender_id, req);
            const qb = await forumRepository.createQueryBuilder('forum')
                .innerJoin('forum.course', 'course')
                .innerJoin('forum.sender', 'sender')
                .where('forum.id = :id', { id: forum.id })
                .select([
                'forum.id',
                'forum.message',
                'forum.file',
                'forum.created_at',
                'course.course_id',
                'sender.user_id',
                'sender.user_name',
                'sender.avatar',
            ])
                .getOne();
            (0, socket_1.sendDataToUser)(uniqueUserIdArray, { data: qb, domain: constants_1.SocketDomain.MessageSend });
            return res.status(200).json({
                message: "Message send successfully",
                status: true,
                data: qb
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateMessage(req, res) {
        try {
            const forumRepository = data_source_1.AppDataSource.getRepository(Forum_entity_1.Forum);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const id = parseInt(req.params.id);
            const { message } = req.body;
            const qb = forumRepository.createQueryBuilder('forum')
                .innerJoinAndSelect('forum.course', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('forum.id = :id', { id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            let forum = await qb.getOne();
            if (!forum) {
                return res.status(403).json({
                    message: "Message not found or you do not have access",
                    status: false
                });
            }
            forum.message = message || forum.message;
            if (req.file) {
                (0, aws_1.deleteFromS3)(forum.file);
                forum.file = await (0, aws_1.uploadToS3)(req.file, "Forum");
            }
            forum = await forumRepository.save(forum);
            const uniqueUserIdArray = await this.getCourseUserIds(forum.course.course_id, req.user.user_id, req);
            (0, socket_1.sendDataToUser)(uniqueUserIdArray, { data: forum, domain: constants_1.SocketDomain.MessageUpdate });
            delete forum.course;
            return res.status(200).json({
                message: "Message update successfully",
                status: true,
                data: forum
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async deleteForum(req, res) {
        try {
            const forumRepository = data_source_1.AppDataSource.getRepository(Forum_entity_1.Forum);
            const id = parseInt(req.params.id);
            const qb = forumRepository.createQueryBuilder('forum')
                .innerJoin('forum.course', 'course')
                .innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id')
                .where('forum.id = :id', { id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const forum = await qb.getOne();
            if (!forum) {
                return res.status(403).json({
                    message: 'Message not found or you do not have access',
                    status: false,
                });
            }
            const deleteResult = await forumRepository.delete(id);
            if (deleteResult.affected === 0) {
                return res.status(500).json({
                    message: 'Delete failed',
                    status: false,
                });
            }
            res.status(200).json({
                message: 'Message delete successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                error: error.message,
                status: false,
            });
        }
    }
    async getMessages(req, res) {
        try {
            const forumRepository = data_source_1.AppDataSource.getRepository(Forum_entity_1.Forum);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const course_id = parseInt(req.params.course_id);
            // Ensure course is in scope: at least one enrolment has a learner in user's org/centre
            if (req.user) {
                const accessQb = userCourseRepository.createQueryBuilder('uc')
                    .innerJoin('uc.learner_id', 'learner')
                    .where("uc.course ->> 'course_id' = :cid", { cid: String(course_id) });
                await (0, organisationFilter_1.applyLearnerScope)(accessQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                const canAccess = await accessQb.getCount() > 0;
                if (!canAccess) {
                    return res.status(403).json({
                        message: 'You do not have access to this course',
                        status: false,
                    });
                }
            }
            // Scope: only messages for this course (course access already verified above via learner scope)
            const qb = forumRepository.createQueryBuilder('forum')
                .innerJoin('forum.course', 'course')
                .innerJoin('forum.sender', 'sender')
                .where('course.course_id = :course_id', { course_id })
                .select([
                'forum.id',
                'forum.message',
                'forum.file',
                'forum.created_at',
                'sender.user_id',
                'sender.user_name',
                'sender.avatar',
            ]);
            const [forum, count] = await qb
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .orderBy('forum.created_at', 'DESC')
                .getManyAndCount();
            return res.status(200).json({
                message: 'Messages retrieved successfully',
                status: true,
                data: forum.reverse(),
                ...(req.query.meta === "true" && {
                    meta_data: {
                        page: req.pagination.page,
                        items: count,
                        page_size: req.pagination.limit,
                        pages: Math.ceil(count / req.pagination.limit)
                    }
                })
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async getForumChat(req, res) {
        try {
            const { user_id } = req.query;
            const courseRepository = data_source_1.AppDataSource.getRepository(Course_entity_1.Course);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const query = courseRepository.createQueryBuilder('course')
                .leftJoin(subQuery => {
                return subQuery
                    .select('forum.course_id', 'course_id')
                    .addSelect('MAX(forum.created_at)', 'latest_forum_created_at')
                    .from(Forum_entity_1.Forum, 'forum')
                    .groupBy('forum.course_id');
            }, 'latest_forum', 'course.course_id = latest_forum.course_id')
                .select([
                'course.course_id',
                'course.course_name',
                'course.course_code',
                'latest_forum.latest_forum_created_at'
            ]);
            if (req.user) {
                query.innerJoin(UserCourse_entity_1.UserCourse, 'uc', "uc.course ->> 'course_id' = CAST(course.course_id AS text)")
                    .innerJoin(Learner_entity_1.Learner, 'learner', 'learner.learner_id = uc.learner_id');
                await (0, organisationFilter_1.applyLearnerScope)(query, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                query.distinct(true);
            }
            if (user_id) {
                const userCoursesQb = userCourseRepository.createQueryBuilder('user_course')
                    .leftJoin('user_course.learner_id', 'learner')
                    .leftJoin('learner.user_id', 'learner_user')
                    .leftJoin('user_course.trainer_id', 'trainer')
                    .leftJoin('user_course.IQA_id', 'IQA')
                    .leftJoin('user_course.LIQA_id', 'LIQA')
                    .leftJoin('user_course.EQA_id', 'EQA')
                    .leftJoin('user_course.employer_id', 'employer')
                    .where('learner_user.user_id = :user_id OR trainer.user_id = :user_id OR IQA.user_id = :user_id OR LIQA.user_id = :user_id OR EQA.user_id = :user_id OR employer.user_id = :user_id', { user_id })
                    .select(['user_course.course->\'course_id\' AS course_id']);
                if (req.user) {
                    await (0, organisationFilter_1.applyLearnerScope)(userCoursesQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                }
                const userCourses = await userCoursesQb.getRawMany();
                const courseIds = Array.from(new Set(userCourses.map((c) => c.course_id).filter(Boolean)));
                if (courseIds.length > 0) {
                    query.andWhere('course.course_id IN (:...courseIds)', { courseIds });
                }
                else {
                    query.andWhere('0 = 1');
                }
            }
            const chatList = await query.getRawMany();
            return res.status(200).json({
                message: 'Forum chat retrieved successfully',
                status: true,
                data: chatList.sort((a, b) => {
                    if (a.latest_forum_created_at === null)
                        return 1;
                    if (b.latest_forum_created_at === null)
                        return -1;
                    return new Date(b.latest_forum_created_at).getTime() - new Date(a.latest_forum_created_at).getTime();
                })
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
}
exports.default = ForumController;
//# sourceMappingURL=ForumController.js.map