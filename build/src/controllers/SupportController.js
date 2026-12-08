"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Support_entity_1 = require("../entity/Support.entity");
const User_entity_1 = require("../entity/User.entity");
const constants_1 = require("../util/constants");
const notification_1 = require("../util/socket/notification");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_2 = require("../util/constants");
class SupportController {
    async createSupport(req, res) {
        try {
            const supportRepository = data_source_1.AppDataSource.getRepository(Support_entity_1.Support);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { request_id, title, description } = req.body;
            if (!request_id || !title || !description) {
                return res.status(400).json({
                    message: "All fields are required",
                    status: false,
                });
            }
            const user = await userRepository.findOneBy({ user_id: request_id });
            if (!user) {
                return res.status(404).json({
                    message: "User not found",
                    status: false
                });
            }
            const support = supportRepository.create({
                request_id: request_id,
                title,
                description,
            });
            const savedSupport = await supportRepository.save(support);
            const adminUsers = await userRepository.createQueryBuilder('user')
                .where(':role = ANY(user.roles)', { role: 'Admin' })
                .getMany();
            const uniqueUserIdSet = new Set();
            adminUsers.forEach(element => {
                uniqueUserIdSet.add(element.user_id);
            });
            const userIds = Array.from(uniqueUserIdSet).filter(a => a);
            const data = {
                data: {
                    title: "New Support request",
                    message: `${user.first_name + " " + user.last_name} create new support request ${savedSupport.title}`
                },
                domain: constants_1.SocketDomain.Notification
            };
            (0, notification_1.SendNotifications)(userIds, data);
            res.status(200).json({
                message: "Support request created successfully",
                status: true,
                data: savedSupport,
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
    async updateSupport(req, res) {
        try {
            const supportId = parseInt(req.params.id);
            const { title, description, status } = req.body;
            if (!title && !description && !status) {
                return res.status(400).json({
                    message: 'At least one field is required',
                    status: false,
                });
            }
            const supportRepository = data_source_1.AppDataSource.getRepository(Support_entity_1.Support);
            const qb = supportRepository.createQueryBuilder('support')
                .innerJoinAndSelect('support.request_id', 'request')
                .where('support.support_id = :supportId', { supportId });
            if (req.user) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_2.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0) {
                        return res.status(403).json({ message: 'Support request not found or you do not have access', status: false });
                    }
                    qb.innerJoin('request.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds !== null && orgIds.length === 0) {
                        return res.status(403).json({ message: 'Support request not found or you do not have access', status: false });
                    }
                    if (orgIds && orgIds.length > 0) {
                        qb.innerJoin('request.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                    }
                }
            }
            const support = await qb.getOne();
            if (!support) {
                return res.status(403).json({
                    message: 'Support request not found or you do not have access',
                    status: false,
                });
            }
            support.title = title || support.title;
            support.description = description || support.description;
            support.status = status || support.status;
            const updatedSupport = await supportRepository.save(support);
            return res.status(200).json({
                message: 'Support request updated successfully',
                status: true,
                data: updatedSupport,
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
    async getSupportList(req, res) {
        try {
            const { status, keyword, request_id, meta } = req.query;
            const supportRepository = data_source_1.AppDataSource.getRepository(Support_entity_1.Support);
            const qb = supportRepository.createQueryBuilder('support')
                .leftJoinAndSelect('support.request_id', 'request')
                .select(['support', 'request.email', 'request.user_name']);
            if (status) {
                if (typeof status !== 'string' || !(status in Support_entity_1.SupportStatus)) {
                    return res.status(400).json({
                        message: 'Invalid status value',
                        status: false,
                    });
                }
                qb.andWhere('support.status = :status', { status: status });
            }
            if (keyword) {
                qb.andWhere('(request.email ILIKE :keyword OR request.user_name ILIKE :keyword)', { keyword: `%${keyword}%` });
            }
            if (request_id) {
                qb.andWhere('request.user_id = :request_id', { request_id: request_id });
            }
            if (req.user) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_2.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0) {
                        return res.status(200).json({
                            message: 'Support requests retrieved successfully',
                            status: true,
                            data: [],
                            ...(meta === 'true' && { meta_data: { page: req.pagination.page, items: 0, page_size: req.pagination.limit, pages: 0 } }),
                        });
                    }
                    qb.innerJoin('request.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (accessibleIds !== null && accessibleIds.length === 0) {
                        return res.status(200).json({
                            message: 'Support requests retrieved successfully',
                            status: true,
                            data: [],
                            ...(meta === 'true' && { meta_data: { page: req.pagination.page, items: 0, page_size: req.pagination.limit, pages: 0 } }),
                        });
                    }
                    if (accessibleIds !== null && accessibleIds.length > 0) {
                        qb.innerJoin('request.userOrganisations', 'userOrganisation')
                            .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                    }
                }
            }
            const [supports, count] = await qb
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .orderBy('support.created_at', 'DESC')
                .getManyAndCount();
            return res.status(200).json({
                message: 'Support requests retrieved successfully',
                status: true,
                data: supports,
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
    async deleteSupport(req, res) {
        try {
            const supportId = parseInt(req.params.id);
            const supportRepository = data_source_1.AppDataSource.getRepository(Support_entity_1.Support);
            const support = await supportRepository.findOne({ where: { support_id: supportId } });
            if (!support) {
                return res.status(404).json({
                    message: 'Support request not found',
                    status: false,
                });
            }
            await supportRepository.remove(support);
            return res.status(200).json({
                message: 'Support request deleted successfully',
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
}
exports.default = SupportController;
//# sourceMappingURL=SupportController.js.map