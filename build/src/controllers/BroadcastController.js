"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Broadcast_entity_1 = require("../entity/Broadcast.entity");
const constants_1 = require("../util/constants");
const User_entity_1 = require("../entity/User.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const notification_1 = require("../util/socket/notification");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const typeorm_1 = require("typeorm");
const organisationFilter_1 = require("../util/organisationFilter");
const mailSend_1 = require("../util/mailSend");
class BroadcastController {
    async createBroadcast(req, res) {
        try {
            const broadcastRepository = data_source_1.AppDataSource.getRepository(Broadcast_entity_1.Broadcast);
            const { title, description } = req.body;
            if (!title || !description) {
                return res.status(400).json({
                    message: "All fields are required",
                    status: false,
                });
            }
            const broadcast = broadcastRepository.create({
                user_id: { user_id: req.user.user_id },
                title,
                description,
            });
            const savedBroadcast = await broadcastRepository.save(broadcast);
            res.status(200).json({
                message: "Broadcast created successfully",
                status: true,
                data: savedBroadcast,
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
    async updateBroadcast(req, res) {
        try {
            const supportId = parseInt(req.params.id);
            const { title, description } = req.body;
            const broadcastRepository = data_source_1.AppDataSource.getRepository(Broadcast_entity_1.Broadcast);
            const broadcast = await broadcastRepository.findOne({ where: { id: supportId }, relations: ['user_id'] });
            if (!broadcast) {
                return res.status(404).json({
                    message: 'Broadcast not found',
                    status: false,
                });
            }
            if (req.user && broadcast.user_id?.user_id) {
                const creatorId = broadcast.user_id.user_id;
                const allowed = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (allowed !== null && !allowed.includes(creatorId)) {
                    return res.status(403).json({
                        message: 'You do not have access to this broadcast',
                        status: false,
                    });
                }
            }
            broadcast.title = title || broadcast.title;
            broadcast.description = description || broadcast.description;
            const updatedBroadcast = await broadcastRepository.save(broadcast);
            return res.status(200).json({
                message: 'broadcast updated successfully',
                status: true,
                data: updatedBroadcast,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async getBroadcastList(req, res) {
        try {
            const { meta } = req.query;
            const broadcastRepository = data_source_1.AppDataSource.getRepository(Broadcast_entity_1.Broadcast);
            const qb = broadcastRepository.createQueryBuilder('broadcast')
                .leftJoinAndSelect('broadcast.user_id', 'user');
            if (req.user) {
                await (0, organisationFilter_1.addUserScopeFilter)(qb, req.user, 'user', (0, organisationFilter_1.getScopeContext)(req));
            }
            const [broadCast, count] = await qb
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .orderBy('broadcast.created_at', 'DESC')
                .getManyAndCount();
            return res.status(200).json({
                message: 'broadcast retrieved successfully',
                status: true,
                data: broadCast,
                ...(meta === 'true' && {
                    meta_data: {
                        page: req.pagination.page,
                        items: count,
                        page_size: req.pagination.limit,
                        pages: Math.ceil(count / req.pagination.limit),
                    },
                }),
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async deleteBroadcast(req, res) {
        try {
            const id = parseInt(req.params.id);
            const broadcastRepository = data_source_1.AppDataSource.getRepository(Broadcast_entity_1.Broadcast);
            const broadcast = await broadcastRepository.findOne({ where: { id }, relations: ['user_id'] });
            if (!broadcast) {
                return res.status(404).json({
                    message: 'Broadcast not found',
                    status: false,
                });
            }
            if (req.user && broadcast.user_id?.user_id) {
                const creatorId = broadcast.user_id.user_id;
                const allowed = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (allowed !== null && !allowed.includes(creatorId)) {
                    return res.status(403).json({
                        message: 'You do not have access to this broadcast',
                        status: false,
                    });
                }
            }
            await broadcastRepository.remove(broadcast);
            return res.status(200).json({
                message: 'Broadcast deleted successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async sendBroadcastMessage(req, res) {
        try {
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const userCourseRepository = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
            const { title, description, user_ids, assign, course_ids } = req.body;
            let usersToAdd = [];
            if (user_ids) {
                const allowedIds = req.user ? await (0, organisationFilter_1.getAccessibleUserIds)(req.user, (0, organisationFilter_1.getScopeContext)(req)) : null;
                const idsToUse = allowedIds !== null ? (Array.isArray(user_ids) ? user_ids.filter((id) => allowedIds.includes(Number(id))) : (allowedIds.includes(Number(user_ids)) ? [user_ids] : [])) : user_ids;
                if (Array.isArray(idsToUse) && idsToUse.length > 0) {
                    usersToAdd = await userRepository.find({ where: { user_id: (0, typeorm_1.In)(idsToUse) }, select: ['user_id', 'roles', 'email', 'first_name', 'last_name'] });
                }
                if (req.user && allowedIds !== null && usersToAdd.length !== (Array.isArray(user_ids) ? user_ids.length : 1)) {
                    return res.status(403).json({
                        message: 'One or more users are outside your scope',
                        status: false,
                    });
                }
            }
            else if (course_ids) {
                const ucQb = userCourseRepository
                    .createQueryBuilder('userCourse')
                    .distinct(true)
                    .innerJoin('userCourse.learner_id', 'learner')
                    .innerJoin('learner.user_id', 'user')
                    .where('userCourse.course ->> \'course_id\' IN (:...course_ids)', { course_ids })
                    .select([
                    'user.user_id AS user_id',
                    'user.email AS email',
                    'user.first_name AS first_name',
                    'user.last_name AS last_name',
                    'user.roles AS roles',
                ]);
                if (req.user) {
                    await (0, organisationFilter_1.applyLearnerScope)(ucQb, req.user, 'learner', {
                        scopeContext: (0, organisationFilter_1.getScopeContext)(req),
                    });
                }
                usersToAdd = await ucQb.getRawMany();
            }
            else if (assign) {
                const assignValue = String(assign).trim();
                const roleMap = {
                    "All": null,
                    "All Learner": constants_1.UserRole.Learner,
                    "All Trainer": constants_1.UserRole.Trainer,
                    "All Employer": constants_1.UserRole.Employer,
                    "All IQA": constants_1.UserRole.IQA,
                    "All LIQA": constants_1.UserRole.LIQA,
                    "All EQA": constants_1.UserRole.EQA
                };
                if (!(assignValue in roleMap)) {
                    return res.status(400).json({
                        message: "Invalid assign value",
                        status: false,
                    });
                }
                if (assignValue === "All Learner") {
                    const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                    const learnerQb = learnerRepository
                        .createQueryBuilder("learner")
                        .leftJoinAndSelect("learner.user_id", "user");
                    if (req.user) {
                        await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, "learner", { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                    }
                    const learnersInScope = await learnerQb.getMany();
                    usersToAdd = learnersInScope
                        .map((l) => l.user_id)
                        .filter((u) => !!u && !!u.user_id);
                }
                else {
                    const role = roleMap[assignValue];
                    const userQb = userRepository
                        .createQueryBuilder("user")
                        .select(["user.user_id", "user.roles", "user.email", "user.first_name", "user.last_name"]);
                    if (req.user) {
                        await (0, organisationFilter_1.addUserScopeFilter)(userQb, req.user, "user", (0, organisationFilter_1.getScopeContext)(req));
                    }
                    if (role === null) {
                        userQb.andWhere("NOT :adminRole = ANY(user.roles)", { adminRole: constants_1.UserRole.Admin });
                    }
                    else {
                        userQb.andWhere(":role = ANY(user.roles)", { role });
                    }
                    usersToAdd = await userQb.getMany();
                }
            }
            const userIds = usersToAdd.map((u) => u.user_id ?? u);
            const senderName = req.user ? `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim() : 'Locker Administrator';
            // Send socket notifications
            const notificationData = {
                data: {
                    title,
                    message: description,
                },
                domain: constants_1.SocketDomain.Notification
            };
            (0, notification_1.SendNotifications)(userIds, notificationData);
            // Send emails to all recipients (if enabled)
            if (usersToAdd.length > 0) {
                const emailPromises = usersToAdd
                    .filter((user) => user.email) // Ensure user has email
                    .map((user) => (0, mailSend_1.sendBroadcastEmail)(user.email, {
                    title,
                    description,
                    senderName,
                    sentAt: new Date().toISOString()
                }).catch((error) => {
                    console.error(`Failed to send email to ${user.email}:`, error);
                    return false;
                }));
                // Execute all email sends in parallel
                await Promise.all(emailPromises);
            }
            res.status(200).json({
                message: "Message broadcast to user successfully created successfully",
                status: true,
                meta: {
                    total_recipients: userIds.length,
                    emails_sent: usersToAdd.filter((u) => u.email).length || 0
                }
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
}
exports.default = BroadcastController;
//# sourceMappingURL=BroadcastController.js.map