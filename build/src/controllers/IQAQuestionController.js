"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IQAQuestionController = void 0;
const data_source_1 = require("../data-source");
const IQAQuestion_entity_1 = require("../entity/IQAQuestion.entity");
const User_entity_1 = require("../entity/User.entity");
const organisationFilter_1 = require("../util/organisationFilter");
const constants_1 = require("../util/constants");
class IQAQuestionController {
    // Add new IQA Question
    async addQuestion(req, res) {
        try {
            const { question, questionType } = req.body;
            if (!question || !questionType) {
                return res.status(400).json({
                    message: 'question and questionType are required',
                    status: false
                });
            }
            // Validate question type
            if (!Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(questionType)) {
                return res.status(400).json({
                    message: 'Invalid questionType. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                    status: false
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const entity = repo.create({
                question,
                questionType,
                isActive: true,
                createdBy: String(req.user.user_id),
                updatedBy: null
            });
            const saved = await repo.save(entity);
            return res.status(201).json({
                message: 'IQA Question created successfully',
                status: true,
                data: saved
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Update IQA Question
    async updateQuestion(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { question, questionType, isActive } = req.body;
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .where('q.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const existing = await qb.getOne();
            if (!existing) {
                return res.status(403).json({
                    message: 'IQA Question not found or you do not have access',
                    status: false
                });
            }
            // Validate question type if provided
            if (questionType && !Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(questionType)) {
                return res.status(400).json({
                    message: 'Invalid questionType. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                    status: false
                });
            }
            const parsedIsActive = typeof isActive === 'string' ?
                isActive.toLowerCase() === 'true' :
                (typeof isActive === 'boolean' ? isActive : existing.isActive);
            repo.merge(existing, {
                question: question ?? existing.question,
                questionType: questionType ?? existing.questionType,
                isActive: parsedIsActive,
                updatedBy: String(req.user.user_id)
            });
            const saved = await repo.save(existing);
            return res.status(200).json({
                message: 'IQA Question updated successfully',
                status: true,
                data: saved
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get all IQA Questions with optional filtering by type
    async getAllQuestions(req, res) {
        try {
            const { questionType, isActive } = req.query;
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .innerJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .leftJoin(User_entity_1.User, 'uu', 'uu.user_id = CAST(q.updatedBy AS INT)')
                .addSelect(['uu.first_name AS updated_first_name', 'uu.last_name AS updated_last_name']);
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(200).json({ message: 'IQA Questions retrieved successfully', status: true, data: [] });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(200).json({ message: 'IQA Questions retrieved successfully', status: true, data: [] });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            // Filter by question type if provided
            if (questionType) {
                if (!Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(questionType)) {
                    return res.status(400).json({
                        message: 'Invalid questionType. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                        status: false
                    });
                }
                qb.andWhere('q.questionType = :questionType', { questionType });
            }
            // Filter by active status if provided
            if (isActive !== undefined) {
                const activeFilter = isActive === 'true' || isActive === true;
                if (questionType) {
                    qb.andWhere('q.isActive = :isActive', { isActive: activeFilter });
                }
                else {
                    qb.andWhere('q.isActive = :isActive', { isActive: activeFilter });
                }
            }
            const questions = await qb
                .orderBy('q.questionType', 'ASC')
                .addOrderBy('q.createdAt', 'DESC')
                .getMany();
            // Format response with creator and updater names
            const formattedQuestions = questions.map(q => ({
                id: q.id,
                question: q.question,
                questionType: q.questionType,
                isActive: q.isActive,
                createdAt: q.createdAt,
                updatedAt: q.updatedAt,
                createdBy: q.createdBy,
                updatedBy: q.updatedBy
            }));
            return res.status(200).json({
                message: 'IQA Questions retrieved successfully',
                status: true,
                data: formattedQuestions
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get IQA Question by ID
    async getQuestionById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .innerJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .leftJoin(User_entity_1.User, 'uu', 'uu.user_id = CAST(q.updatedBy AS INT)')
                .addSelect(['uu.first_name AS updated_first_name', 'uu.last_name AS updated_last_name'])
                .where('q.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(404).json({ message: 'IQA Question not found', status: false });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(404).json({ message: 'IQA Question not found', status: false });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const question = await qb.getOne();
            if (!question) {
                return res.status(403).json({
                    message: 'IQA Question not found or you do not have access',
                    status: false
                });
            }
            return res.status(200).json({
                message: 'IQA Question retrieved successfully',
                status: true,
                data: question
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Toggle active status
    async toggleActive(req, res) {
        try {
            const id = parseInt(req.params.id);
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .where('q.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const question = await qb.getOne();
            if (!question) {
                return res.status(403).json({
                    message: 'IQA Question not found or you do not have access',
                    status: false
                });
            }
            question.isActive = !question.isActive;
            question.updatedBy = String(req.user.user_id);
            await repo.save(question);
            return res.status(200).json({
                message: 'IQA Question status toggled successfully',
                status: true,
                data: {
                    id: question.id,
                    isActive: question.isActive
                }
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Delete IQA Question (soft delete by setting isActive to false)
    async deleteQuestion(req, res) {
        try {
            const id = parseInt(req.params.id);
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .where('q.id = :id', { id });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(403).json({ message: 'IQA Question not found or you do not have access', status: false });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const question = await qb.getOne();
            if (!question) {
                return res.status(403).json({
                    message: 'IQA Question not found or you do not have access',
                    status: false
                });
            }
            const result = await repo.delete(id);
            if (result.affected === 0) {
                return res.status(403).json({
                    message: 'IQA Question not found or you do not have access',
                    status: false
                });
            }
            return res.status(200).json({
                message: 'IQA Question deleted successfully',
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get questions by type
    async getQuestionsByType(req, res) {
        try {
            const { type } = req.params;
            const { isActive } = req.query;
            if (!Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(type)) {
                return res.status(400).json({
                    message: 'Invalid question type. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                    status: false
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .addSelect(['u.first_name', 'u.last_name'])
                .where('q.questionType = :type', { type });
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(200).json({ message: `IQA Questions of type '${type}' retrieved successfully`, status: true, data: [] });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(200).json({ message: `IQA Questions of type '${type}' retrieved successfully`, status: true, data: [] });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            // Filter by active status if provided
            if (isActive !== undefined) {
                const activeFilter = isActive === 'true' || isActive === true;
                qb.andWhere('q.isActive = :isActive', { isActive: activeFilter });
            }
            const questions = await qb
                .orderBy('q.createdAt', 'DESC')
                .getMany();
            return res.status(200).json({
                message: `IQA Questions of type '${type}' retrieved successfully`,
                status: true,
                data: questions
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Bulk save/edit questions by type - Save all questions for a specific type at once
    async bulkSaveQuestionsByType(req, res) {
        try {
            const { questionType, questions } = req.body;
            if (!questionType || !questions || !Array.isArray(questions)) {
                return res.status(400).json({
                    message: 'questionType and questions array are required',
                    status: false
                });
            }
            // Validate question type
            if (!Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(questionType)) {
                return res.status(400).json({
                    message: 'Invalid questionType. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                    status: false
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const userId = String(req.user.user_id);
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const accessibleUserIds = await (0, organisationFilter_1.getAccessibleUserIds)(req.user, scopeContext);
            const scopeUserIdsStr = accessibleUserIds === null ? null : accessibleUserIds.map(String);
            // Start a transaction
            await data_source_1.AppDataSource.transaction(async (transactionalEntityManager) => {
                // Deactivate only in-scope existing questions of this type
                if (scopeUserIdsStr !== null && scopeUserIdsStr.length === 0) {
                    // No access - skip deactivate
                }
                else {
                    const qb = transactionalEntityManager.createQueryBuilder()
                        .update(IQAQuestion_entity_1.IQAQuestion)
                        .set({ isActive: false, updatedBy: userId })
                        .where('questionType = :questionType', { questionType })
                        .andWhere('isActive = :isActive', { isActive: true });
                    if (scopeUserIdsStr !== null) {
                        qb.andWhere('createdBy IN (:...uids)', { uids: scopeUserIdsStr });
                    }
                    await qb.execute();
                }
                // Then create/update questions
                for (let i = 0; i < questions.length; i++) {
                    const questionData = questions[i];
                    if (!questionData.question || questionData.question.trim() === '') {
                        continue; // Skip empty questions
                    }
                    if (questionData.id) {
                        const existingQuestion = await transactionalEntityManager.findOne(IQAQuestion_entity_1.IQAQuestion, {
                            where: { id: questionData.id }
                        });
                        if (existingQuestion) {
                            if (scopeUserIdsStr !== null && !scopeUserIdsStr.includes(existingQuestion.createdBy)) {
                                continue; // Out of scope, skip
                            }
                            transactionalEntityManager.merge(IQAQuestion_entity_1.IQAQuestion, existingQuestion, {
                                question: questionData.question.trim(),
                                isActive: true,
                                updatedBy: userId
                            });
                            await transactionalEntityManager.save(existingQuestion);
                        }
                    }
                    else {
                        const newQuestion = transactionalEntityManager.create(IQAQuestion_entity_1.IQAQuestion, {
                            question: questionData.question.trim(),
                            questionType,
                            isActive: true,
                            createdBy: userId,
                            updatedBy: null
                        });
                        await transactionalEntityManager.save(newQuestion);
                    }
                }
            });
            // Return updated questions for the type (scoped)
            const returnQb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .where('q.questionType = :questionType', { questionType })
                .andWhere('q.isActive = :isActive', { isActive: true })
                .orderBy('q.createdAt', 'ASC');
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext2 = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext2);
                    if (centreIds !== null && centreIds.length > 0) {
                        returnQb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                    }
                    else if (centreIds !== null) {
                        return res.status(200).json({ message: `Bulk save completed for ${questionType} questions`, status: true, data: [] });
                    }
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext2);
                    if (orgIds !== null && orgIds.length > 0) {
                        returnQb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                    }
                    else if (orgIds !== null) {
                        return res.status(200).json({ message: `Bulk save completed for ${questionType} questions`, status: true, data: [] });
                    }
                }
            }
            const updatedQuestions = await returnQb.getMany();
            return res.status(200).json({
                message: `Bulk save completed for ${questionType} questions`,
                status: true,
                data: updatedQuestions
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
    // Get questions by type with numbered format for bulk editing
    async getQuestionsByTypeForBulkEdit(req, res) {
        try {
            const { type } = req.params;
            if (!Object.values(IQAQuestion_entity_1.IQAQuestionType).includes(type)) {
                return res.status(400).json({
                    message: 'Invalid question type. Must be one of: Observe Assessor, Learner Interview, Employer Interview, Final Check',
                    status: false
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(IQAQuestion_entity_1.IQAQuestion);
            const qb = repo.createQueryBuilder('q')
                .leftJoin(User_entity_1.User, 'u', 'u.user_id = CAST(q.createdBy AS INT)')
                .where('q.questionType = :type', { type: type })
                .andWhere('q.isActive = :isActive', { isActive: true })
                .orderBy('q.createdAt', 'ASC');
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) !== constants_1.UserRole.MasterAdmin) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const role = (0, organisationFilter_1.resolveUserRole)(req.user);
                if (role === constants_1.UserRole.CentreAdmin) {
                    const centreIds = await (0, organisationFilter_1.getAccessibleCentreIds)(req.user, scopeContext);
                    if (centreIds === null || centreIds.length === 0)
                        return res.status(200).json({ message: `Questions for bulk edit - ${type}`, status: true, data: { questionType: type, questions: [], totalQuestions: 0, maxQuestions: 30 } });
                    qb.innerJoin('u.userCentres', 'uc').andWhere('uc.centre_id IN (:...centreIds)', { centreIds });
                }
                else {
                    const orgIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                    if (orgIds === null || orgIds.length === 0)
                        return res.status(200).json({ message: `Questions for bulk edit - ${type}`, status: true, data: { questionType: type, questions: [], totalQuestions: 0, maxQuestions: 30 } });
                    qb.innerJoin('u.userOrganisations', 'uo').andWhere('uo.organisation_id IN (:...orgIds)', { orgIds });
                }
            }
            const questions = await qb.getMany();
            // Format questions with sequential numbering
            const formattedQuestions = questions.map((question, index) => ({
                id: question.id,
                questionNumber: index + 1,
                question: question.question,
                questionType: question.questionType,
                createdAt: question.createdAt,
                updatedAt: question.updatedAt
            }));
            // Add empty slots up to 30 questions (Smart Assessor limit reference)
            const maxQuestions = 30;
            const emptySlots = [];
            for (let i = questions.length + 1; i <= maxQuestions; i++) {
                emptySlots.push({
                    id: null,
                    questionNumber: i,
                    question: '',
                    questionType: type,
                    createdAt: null,
                    updatedAt: null
                });
            }
            const allQuestions = [...formattedQuestions, ...emptySlots];
            return res.status(200).json({
                message: `Questions for bulk edit - ${type}`,
                status: true,
                data: {
                    questionType: type,
                    questions: allQuestions,
                    totalQuestions: questions.length,
                    maxQuestions: maxQuestions
                }
            });
        }
        catch (error) {
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: error.message
            });
        }
    }
}
exports.IQAQuestionController = IQAQuestionController;
exports.default = IQAQuestionController;
//# sourceMappingURL=IQAQuestionController.js.map