"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SendNotifications = exports.SendNotification = void 0;
const data_source_1 = require("../../data-source");
const Notification_entity_1 = require("../../entity/Notification.entity");
const socket_1 = require("../../socket/socket");
const SendNotification = async (user_id, data) => {
    try {
        const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
        (0, socket_1.sendDataToUser)([user_id], data);
        const notification = notificationRepository.create({
            user_id,
            title: data.data.title,
            message: data.data.message
        });
        const savedNotification = await notificationRepository.save(notification);
        return savedNotification;
    }
    catch (err) {
        console.log(err);
    }
};
exports.SendNotification = SendNotification;
const SendNotifications = async (user_ids, data) => {
    try {
        const notificationRepository = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
        console.log(data);
        (0, socket_1.sendDataToUser)(user_ids, data);
        const notifications = user_ids.map(user_id => {
            return notificationRepository.create({
                user_id,
                title: data.data.title,
                message: data.data.message
            });
        });
        // Save all notifications in one go
        const savedNotifications = await notificationRepository.save(notifications);
        return savedNotifications;
    }
    catch (err) {
        console.log(err);
    }
};
exports.SendNotifications = SendNotifications;
//# sourceMappingURL=notification.js.map