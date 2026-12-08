"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Notification_entity_1 = require("../entity/Notification.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class NotificationController {
    async getNotificationForUser(req, res) {
        try {
            const notifictionRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
            const userId = req.user.user_id;
            // Use query builder to add organization filtering
            const qb = notifictionRepository.createQueryBuilder('notification')
                .leftJoin('notification.user_id', 'user')
                .where('user.user_id = :userId', { userId });
            // Add organization filtering - ensure user belongs to accessible organizations
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null && accessibleIds.length > 0) {
                    qb.leftJoin('user.userOrganisations', 'userOrganisation')
                        .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                }
                else if (accessibleIds !== null && accessibleIds.length === 0) {
                    return res.status(200).json({
                        data: [],
                        message: 'Notification fetched successfully',
                        status: true,
                    });
                }
            }
            const notification = await qb
                .orderBy('notification.created_at', 'DESC')
                .getMany();
            res.status(200).json({
                data: notification,
                message: 'Notification fetched successfully',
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
    async deleteSingleNotification(req, res) {
        try {
            const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
            const id = req.params.id;
            const notification = await notificationRepository.findOne({ where: { notification_id: id } });
            if (!notification) {
                return res.status(404).json({
                    message: 'notification not found',
                    status: false,
                });
            }
            await notificationRepository.remove(notification);
            res.status(200).json({
                message: 'Notification delete successfully',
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
    async deletemultipleNotification(req, res) {
        try {
            const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
            await notificationRepository.delete({
                user_id: { user_id: req.user.user_id },
            });
            res.status(200).json({
                message: 'Notification delete successfully',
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
    async readSingleNotification(req, res) {
        try {
            const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
            const id = req.params.id;
            const updateResult = await notificationRepository.update({ notification_id: id }, { read: true });
            if (updateResult.affected === 0) {
                return res.status(404).json({
                    message: 'Notification not found',
                    status: false,
                });
            }
            res.status(200).json({
                message: 'Marked as read successfully',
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
    async readAllNotification(req, res) {
        try {
            const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
            const updateResult = await notificationRepository
                .createQueryBuilder()
                .update(Notification_entity_1.Notification)
                .set({ read: true })
                .where('user_id = :userId AND read = :read', { userId: req.user.user_id, read: false })
                .execute();
            console.log(updateResult);
            if (updateResult.affected === 0) {
                return res.status(404).json({
                    message: 'No notifications found for the user',
                    status: false,
                });
            }
            res.status(200).json({
                message: 'All notifications marked as read successfully',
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
}
exports.default = NotificationController;
//# sourceMappingURL=NotificationController.js.map