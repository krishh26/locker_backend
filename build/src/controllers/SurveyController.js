"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const constants_1 = require("../util/constants");
const typeorm_1 = require("typeorm");
const Survey_entity_1 = require("../entity/Survey.entity");
const SurveyQuestion_entity_1 = require("../entity/SurveyQuestion.entity");
const SurveyResponse_entity_1 = require("../entity/SurveyResponse.entity");
const SurveyAllocation_entity_1 = require("../entity/SurveyAllocation.entity");
const User_entity_1 = require("../entity/User.entity");
const Notification_entity_1 = require("../entity/Notification.entity");
const nodemailer_1 = require("../util/nodemailer");
const mailSend_1 = require("../util/mailSend");
const organisationFilter_1 = require("../util/organisationFilter");
/** Load survey by id with org scope. Returns null if not found or out of scope. */
async function getSurveyByIdScoped(repo, surveyId, req, extraWhere) {
    const qb = repo.createQueryBuilder('survey').where('survey.id = :id', { id: surveyId });
    if (req.user) {
        const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
        if (accessibleIds !== null) {
            if (accessibleIds.length === 0)
                return null;
            qb.andWhere('survey.organizationId IN (:...orgIds)', { orgIds: accessibleIds.map(String) });
        }
    }
    if (extraWhere?.status)
        qb.andWhere('survey.status = :status', { status: extraWhere.status });
    return qb.getOne();
}
class SurveyController {
    async getSurveys(req, res) {
        try {
            const { status, userId, organizationId, search } = req.query;
            const repo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const qb = repo.createQueryBuilder('survey');
            if (status) {
                if (!Object.values(Survey_entity_1.SurveyStatus).includes(status)) {
                    return res.status(400).json({
                        message: 'Invalid status filter',
                        status: false,
                    });
                }
                qb.andWhere('survey.status = :status', { status });
            }
            if (userId) {
                qb.andWhere('survey.userId = :userId', { userId });
            }
            let tempid = Number(organizationId);
            if (organizationId) {
                qb.andWhere('survey.organizationId = :organizationId', { organizationId: tempid });
            }
            // Add organization filtering (Survey has organizationId field)
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null) {
                    if (accessibleIds.length === 0) {
                        return res.status(200).json({
                            message: 'Surveys retrieved successfully',
                            status: true,
                            data: {
                                surveys: [],
                                pagination: {
                                    page: Number(req.pagination?.page || 1),
                                    limit: Number(req.pagination?.limit || 10),
                                    total: 0,
                                    totalPages: 0,
                                },
                            },
                        });
                    }
                    // Filter by organizationId (convert to string for comparison)
                    qb.andWhere('survey.organizationId IN (:...orgIds)', {
                        orgIds: accessibleIds.map(id => id.toString())
                    });
                }
            }
            if (search) {
                qb.andWhere('(survey.name ILIKE :search OR survey.description ILIKE :search)', { search: `%${search}%` });
            }
            const page = req.pagination?.page || 1;
            const limit = req.pagination?.limit || 10;
            const skip = req.pagination?.skip || 0;
            const [surveys, total] = await qb
                .orderBy('survey.createdAt', 'DESC')
                .skip(skip)
                .take(limit)
                .getManyAndCount();
            // total count of questions in the each survey using survey id
            const totalQuestions = await data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion).createQueryBuilder('question')
                .select('question.surveyId', 'surveyId')
                .addSelect('COUNT(question.id)', 'totalQuestions')
                .groupBy('question.surveyId')
                .getRawMany();
            const totalResponses = await data_source_1.AppDataSource.getRepository(SurveyResponse_entity_1.SurveyResponse).createQueryBuilder('response')
                .select('response.surveyId', 'surveyId')
                .addSelect('COUNT(response.id)', 'totalResponses')
                .groupBy('response.surveyId')
                .getRawMany();
            const surveysWithTotal = surveys.map(survey => {
                const totalQuestion = totalQuestions.find(question => question.surveyId === survey.id);
                const totalResponse = totalResponses.find(response => response.surveyId === survey.id);
                return {
                    ...survey,
                    totalQuestions: totalQuestion?.totalQuestions || 0,
                    totalResponses: totalResponse?.totalResponses || 0
                };
            });
            return res.status(200).json({
                message: 'Surveys retrieved successfully',
                status: true,
                data: {
                    surveys: surveysWithTotal,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async getSurveyById(req, res) {
        try {
            const { surveyId } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const survey = await getSurveyByIdScoped(repo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            return res.status(200).json({
                message: 'Survey retrieved successfully',
                status: true,
                data: { survey },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async createSurvey(req, res) {
        try {
            const { name, description, status, background, organizationId, expirationDate } = req.body;
            if (!name || String(name).trim().length < 2) {
                return res.status(400).json({
                    message: 'Name must be at least 2 characters',
                    status: false,
                });
            }
            if (status && ![Survey_entity_1.SurveyStatus.Draft, Survey_entity_1.SurveyStatus.Published].includes(status)) {
                return res.status(400).json({
                    message: 'Status must be Draft or Published',
                    status: false,
                });
            }
            let parsedBackground = null;
            try {
                if (background) {
                    if (!background.type || !background.value) {
                        return res.status(400).json({
                            message: 'Background is required',
                            status: false,
                        });
                    }
                    if (![Survey_entity_1.SurveyBackgroundType.Gradient, Survey_entity_1.SurveyBackgroundType.Image].includes(background.type)) {
                        return res.status(400).json({
                            message: 'Background type must be gradient or image',
                            status: false,
                        });
                    }
                    parsedBackground = {
                        type: background.type,
                        value: background.value,
                    };
                }
            }
            catch (err) {
                return res.status(400).json({
                    message: err.message,
                    status: false,
                });
            }
            const repo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const survey = repo.create({
                name: String(name).trim(),
                description: description ?? null,
                status: status ?? Survey_entity_1.SurveyStatus.Draft,
                backgroundType: parsedBackground?.type ?? null,
                backgroundValue: parsedBackground?.value ?? null,
                userId: req.user?.user_id ? String(req.user.user_id) : null,
                organizationId: organizationId ?? null,
                expirationDate: expirationDate ?? null
            });
            const saved = await repo.save(survey);
            return res.status(201).json({
                message: 'Survey created successfully',
                status: true,
                data: { survey: saved },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async updateSurvey(req, res) {
        try {
            const { surveyId } = req.params;
            const { name, description, status, background, organizationId, expirationDate } = req.body;
            const repo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const survey = await getSurveyByIdScoped(repo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to update this survey',
                    status: false,
                });
            }
            if (name !== undefined) {
                if (String(name).trim().length < 2) {
                    return res.status(400).json({
                        message: 'Name must be at least 2 characters',
                        status: false,
                    });
                }
                survey.name = String(name).trim();
            }
            if (description !== undefined) {
                survey.description = description ?? null;
            }
            if (expirationDate !== undefined) {
                survey.expirationDate = expirationDate;
            }
            if (status !== undefined) {
                if (![Survey_entity_1.SurveyStatus.Draft, Survey_entity_1.SurveyStatus.Published, Survey_entity_1.SurveyStatus.Archived].includes(status)) {
                    return res.status(400).json({
                        message: 'Invalid status value',
                        status: false,
                    });
                }
                survey.status = status;
            }
            if (organizationId !== undefined) {
                survey.organizationId = organizationId ?? null;
            }
            if (background !== undefined) {
                if (!background) {
                    survey.backgroundType = null;
                    survey.backgroundValue = null;
                }
                else {
                    try {
                        if (!background.type || !background.value) {
                            return res.status(400).json({
                                message: 'Background is required',
                                status: false,
                            });
                        }
                        if (![Survey_entity_1.SurveyBackgroundType.Gradient, Survey_entity_1.SurveyBackgroundType.Image].includes(background.type)) {
                            return res.status(400).json({
                                message: 'Background type must be gradient or image',
                                status: false,
                            });
                        }
                        survey.backgroundType = background.type;
                        survey.backgroundValue = background.value;
                    }
                    catch (err) {
                        return res.status(400).json({
                            message: err.message,
                            status: false,
                        });
                    }
                }
            }
            const updated = await repo.save(survey);
            return res.status(200).json({
                message: 'Survey updated successfully',
                status: true,
                data: { survey: updated },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async deleteSurvey(req, res) {
        try {
            const { surveyId } = req.params;
            const repo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const survey = await getSurveyByIdScoped(repo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to delete this survey',
                    status: false,
                });
            }
            await repo.delete(surveyId);
            return res.status(200).json({
                message: 'Survey deleted successfully',
                status: true,
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async applyTemplate(req, res) {
        try {
            const { surveyId } = req.params;
            const { templateKey, background, questions } = req.body;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to manage this survey',
                    status: false,
                });
            }
            // Validate questions array
            if (!Array.isArray(questions) || questions.length === 0) {
                return res.status(400).json({
                    message: 'Questions array is required and must not be empty',
                    status: false,
                });
            }
            // Validate background if provided
            let parsedBackground = null;
            if (background) {
                if (!background.type || !background.value) {
                    return res.status(400).json({
                        message: 'background.type and background.value are required when background is provided',
                        status: false,
                    });
                }
                if (![Survey_entity_1.SurveyBackgroundType.Gradient, Survey_entity_1.SurveyBackgroundType.Image].includes(background.type)) {
                    return res.status(400).json({
                        message: 'Background type must be gradient or image',
                        status: false,
                    });
                }
                parsedBackground = { type: background.type, value: background.value };
            }
            // Validate all questions before transaction
            const validationErrors = [];
            const normalizedQuestions = [];
            for (let i = 0; i < questions.length; i++) {
                const q = questions[i];
                const { errors, normalized } = validateQuestionPayload(q, false);
                if (errors.length) {
                    validationErrors.push(...errors.map(err => ({ field: `questions[${i}].${err.field}`, message: err.message })));
                }
                else if (normalized) {
                    normalizedQuestions.push({
                        title: normalized.title,
                        description: normalized.description ?? null,
                        type: normalized.type,
                        required: normalized.required ?? false,
                        options: normalized.options ?? null,
                        order: normalized.order ?? 0, // Will be recalculated in transaction
                    });
                }
            }
            if (validationErrors.length > 0) {
                return res.status(400).json({
                    message: 'Validation failed',
                    status: false,
                    errors: validationErrors,
                });
            }
            // Execute all operations in a single transaction
            const result = await data_source_1.AppDataSource.transaction(async (transactionalEntityManager) => {
                // Get current max order to append questions after existing ones
                const existingMaxOrder = await transactionalEntityManager
                    .createQueryBuilder(SurveyQuestion_entity_1.SurveyQuestion, 'q')
                    .select('MAX(q.order)', 'maxOrder')
                    .where('q.surveyId = :surveyId', { surveyId })
                    .getRawOne();
                const startOrder = existingMaxOrder?.maxOrder !== null && existingMaxOrder?.maxOrder !== undefined
                    ? Number(existingMaxOrder.maxOrder) + 1
                    : 0;
                // Update survey background and templateKey
                const surveyUpdateData = {};
                if (parsedBackground) {
                    surveyUpdateData.backgroundType = parsedBackground.type;
                    surveyUpdateData.backgroundValue = parsedBackground.value;
                }
                if (templateKey !== undefined) {
                    surveyUpdateData.templateKey = templateKey || null;
                }
                if (Object.keys(surveyUpdateData).length > 0) {
                    await transactionalEntityManager.update(Survey_entity_1.Survey, { id: surveyId }, surveyUpdateData);
                }
                // Create all questions with proper order
                const transactionQuestionRepo = transactionalEntityManager.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
                const createdQuestions = [];
                for (let i = 0; i < normalizedQuestions.length; i++) {
                    const q = normalizedQuestions[i];
                    const question = transactionQuestionRepo.create({
                        surveyId,
                        title: q.title,
                        description: q.description,
                        type: q.type,
                        required: q.required,
                        options: q.options,
                        order: startOrder + i,
                    });
                    const saved = await transactionQuestionRepo.save(question);
                    createdQuestions.push(saved);
                }
                // Reload survey to get updated timestamp
                const updatedSurvey = await transactionalEntityManager.findOne(Survey_entity_1.Survey, { where: { id: surveyId } });
                return {
                    survey: updatedSurvey,
                    questions: createdQuestions,
                };
            });
            return res.status(200).json({
                message: 'Template applied successfully',
                status: true,
                data: {
                    survey: result.survey,
                    questions: result.questions,
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async getQuestionsForSurvey(req, res) {
        try {
            const { surveyId } = req.params;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to access questions',
                    status: false,
                });
            }
            const questions = await questionRepo.find({
                where: { surveyId },
                order: { order: 'ASC' },
            });
            return res.status(200).json({
                message: 'Questions retrieved successfully',
                status: true,
                data: { questions },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async createQuestion(req, res) {
        try {
            const { surveyId } = req.params;
            const payload = req.body;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to manage questions',
                    status: false,
                });
            }
            const { errors, normalized } = validateQuestionPayload(payload);
            if (errors.length) {
                return res.status(400).json({
                    message: 'Validation failed',
                    status: false,
                });
            }
            let order = normalized.order;
            if (order === undefined) {
                const lastQuestion = await questionRepo.findOne({
                    where: { surveyId },
                    order: { order: 'DESC' },
                });
                order = lastQuestion ? lastQuestion.order + 1 : 0;
            }
            const question = questionRepo.create({
                surveyId,
                title: normalized.title,
                description: normalized.description ?? null,
                type: normalized.type,
                required: normalized.required ?? false,
                options: payload.options ?? null,
                statements: payload.statements ?? null,
                order,
            });
            const saved = await questionRepo.save(question);
            return res.status(201).json({
                message: 'Question created successfully',
                status: true,
                data: { question: saved },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async updateQuestion(req, res) {
        try {
            const { surveyId, questionId } = req.params;
            const payload = req.body;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to manage questions',
                    status: false,
                });
            }
            const question = await questionRepo.findOne({ where: { id: questionId, surveyId } });
            if (!question) {
                return res.status(404).json({
                    message: 'Question not found',
                    status: false,
                });
            }
            const { errors, normalized } = validateQuestionPayload(payload, true);
            if (errors.length) {
                return res.status(400).json({
                    message: 'Validation failed',
                    status: false,
                });
            }
            question.title = normalized.title ?? question.title;
            question.description = normalized.description !== undefined ? normalized.description : question.description;
            question.type = normalized.type ?? question.type;
            question.required = normalized.required ?? question.required;
            question.options = payload.options !== undefined ? payload.options : question.options;
            question.statements = payload.statements !== undefined ? payload.statements : question.statements;
            question.order = normalized.order ?? question.order;
            const saved = await questionRepo.save(question);
            return res.status(200).json({
                message: 'Question updated successfully',
                status: true,
                data: { question: saved },
            });
        }
        catch (error) {
            return res.status(500).json({
                message: error.message,
                status: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async deleteQuestion(req, res) {
        try {
            const { surveyId, questionId } = req.params;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    message: 'Not allowed to manage questions',
                    status: false,
                });
            }
            const question = await questionRepo.findOne({ where: { id: questionId, surveyId } });
            if (!question) {
                return res.status(404).json({
                    message: 'Question not found',
                    status: false,
                });
            }
            await questionRepo.delete(questionId);
            // Reorder remaining questions
            const remaining = await questionRepo.find({ where: { surveyId }, order: { order: 'ASC' } });
            await Promise.all(remaining.map((q, index) => questionRepo.update(q.id, { order: index })));
            return res.status(200).json({
                message: 'Question deleted successfully',
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async reorderQuestions(req, res) {
        try {
            const { surveyId } = req.params;
            const { questionIds } = req.body;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    success: false,
                    message: 'Not allowed to manage questions',
                    status: false,
                });
            }
            if (!Array.isArray(questionIds) || !questionIds.length) {
                return res.status(400).json({
                    message: 'questionIds array is required',
                    status: false,
                });
            }
            const existingQuestions = await questionRepo.find({
                where: { surveyId },
                select: ['id'],
            });
            const existingIds = existingQuestions.map((q) => q.id);
            const allPresent = questionIds.every((id) => existingIds.includes(id));
            if (!allPresent || existingIds.length !== questionIds.length) {
                return res.status(400).json({
                    message: 'questionIds must include all survey questions',
                    status: false,
                });
            }
            await data_source_1.AppDataSource.transaction(async (manager) => {
                for (let i = 0; i < questionIds.length; i++) {
                    await manager.update(SurveyQuestion_entity_1.SurveyQuestion, { id: questionIds[i] }, { order: i });
                }
            });
            const updated = await questionRepo.find({ where: { surveyId }, order: { order: 'ASC' } });
            return res.status(200).json({
                success: true,
                data: { questions: updated },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async getResponsesForSurvey(req, res) {
        try {
            const { surveyId } = req.params;
            const { startDate, endDate } = req.query;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const responseRepo = data_source_1.AppDataSource.getRepository(SurveyResponse_entity_1.SurveyResponse);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    success: false,
                    message: 'Not allowed to view responses',
                    status: false,
                });
            }
            const qb = responseRepo.createQueryBuilder('response').where('response.surveyId = :surveyId', { surveyId });
            if (startDate) {
                qb.andWhere('response.submittedAt >= :startDate', { startDate });
            }
            if (endDate) {
                qb.andWhere('response.submittedAt <= :endDate', { endDate });
            }
            const page = req.pagination?.page || 1;
            const limit = req.pagination?.limit || 10;
            const skip = req.pagination?.skip || 0;
            const [responses, total] = await qb
                .orderBy('response.submittedAt', 'DESC')
                .skip(skip)
                .take(limit)
                .getManyAndCount();
            return res.status(200).json({
                success: true,
                data: {
                    responses,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async getResponseById(req, res) {
        try {
            const { surveyId, responseId } = req.params;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const responseRepo = data_source_1.AppDataSource.getRepository(SurveyResponse_entity_1.SurveyResponse);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (!canManageSurvey(req, survey)) {
                return res.status(403).json({
                    success: false,
                    message: 'Not allowed to view responses',
                    status: false,
                });
            }
            const responseEntity = await responseRepo.findOne({ where: { id: responseId, surveyId } });
            if (!responseEntity) {
                return res.status(404).json({
                    message: 'Response not found',
                    status: false,
                });
            }
            return res.status(200).json({
                success: true,
                data: { response: responseEntity },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async submitSurveyResponse(req, res) {
        try {
            const { surveyId } = req.params;
            const { userId, email, answers } = req.body;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const responseRepo = data_source_1.AppDataSource.getRepository(SurveyResponse_entity_1.SurveyResponse);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            if (survey.status !== Survey_entity_1.SurveyStatus.Published) {
                return res.status(400).json({
                    success: false,
                    message: 'Survey is not available for responses',
                    status: false,
                });
            }
            const questions = await questionRepo.find({ where: { surveyId }, order: { order: 'ASC' } });
            const validationErrors = await validateAnswers(questions, answers || {});
            if (validationErrors.length) {
                return res.status(400).json({
                    message: 'Validation failed',
                    status: false,
                });
            }
            const responseEntity = responseRepo.create({
                surveyId,
                userId: userId ?? null,
                email: email ?? null,
                answers: answers || {},
            });
            const saved = await responseRepo.save(responseEntity);
            return res.status(201).json({
                success: true,
                data: { response: saved },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async deleteResponse(req, res) {
        try {
            const { surveyId, responseId } = req.params;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const responseRepo = data_source_1.AppDataSource.getRepository(SurveyResponse_entity_1.SurveyResponse);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            const responseEntity = await responseRepo.findOne({ where: { id: responseId, surveyId } });
            if (!responseEntity) {
                return res.status(404).json({
                    message: 'Response not found',
                    status: false,
                });
            }
            const currentUserId = req.user?.user_id ? String(req.user.user_id) : null;
            if (!isAdmin(req) &&
                survey.userId !== currentUserId &&
                responseEntity.userId !== currentUserId) {
                return res.status(403).json({
                    success: false,
                    message: 'Not allowed to delete this response',
                    status: false,
                });
            }
            await responseRepo.delete(responseId);
            return res.status(200).json({
                success: true,
                message: 'Response deleted successfully',
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                error: { code: 'INTERNAL_ERROR', message: error.message },
            });
        }
    }
    async getPublishedSurveyWithQuestions(req, res) {
        try {
            const { surveyId } = req.params;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const questionRepo = data_source_1.AppDataSource.getRepository(SurveyQuestion_entity_1.SurveyQuestion);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req, { status: Survey_entity_1.SurveyStatus.Published });
            if (!survey) {
                return res.status(403).json({
                    success: false,
                    message: 'Survey not available or you do not have access',
                    status: false,
                });
            }
            const questions = await questionRepo.find({
                where: { surveyId },
                order: { order: 'ASC' },
            });
            return res.status(200).json({
                success: true,
                data: {
                    survey: {
                        id: survey.id,
                        name: survey.name,
                        description: survey.description,
                        status: survey.status,
                        background: survey.backgroundType && survey.backgroundValue ? {
                            type: survey.backgroundType,
                            value: survey.backgroundValue,
                        } : null,
                        expirationDate: survey.expirationDate
                    },
                    questions,
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: error.message,
                status: false,
            });
        }
    }
    async allocateSurvey(req, res) {
        try {
            const { survey_id, allocations } = req.body;
            // Validate request payload
            if (!survey_id) {
                return res.status(400).json({
                    message: 'survey_id is required',
                    status: false,
                });
            }
            if (!Array.isArray(allocations) || allocations.length === 0) {
                return res.status(400).json({
                    message: 'allocations array is required and must not be empty',
                    status: false,
                });
            }
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const allocationRepo = data_source_1.AppDataSource.getRepository(SurveyAllocation_entity_1.SurveyAllocation);
            const userRepo = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const survey = await getSurveyByIdScoped(surveyRepo, survey_id, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            // Validate all users exist and validate roles
            const userIds = allocations.map((a) => a.user_id);
            const uniqueUserIds = [...new Set(userIds)];
            const users = await userRepo.find({
                where: { user_id: (0, typeorm_1.In)(uniqueUserIds) },
            });
            if (users.length !== uniqueUserIds.length) {
                return res.status(400).json({
                    message: 'One or more users not found',
                    status: false,
                });
            }
            // Validate allocations payload
            const validationErrors = [];
            const normalizedAllocations = [];
            for (let i = 0; i < allocations.length; i++) {
                const alloc = allocations[i];
                if (!alloc.user_id || typeof alloc.user_id !== 'number') {
                    validationErrors.push({ field: `allocations[${i}].user_id`, message: 'user_id is required and must be a number' });
                    continue;
                }
                if (!alloc.role || !Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).includes(alloc.role)) {
                    validationErrors.push({
                        field: `allocations[${i}].role`,
                        message: `role must be one of: ${Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).join(', ')}`
                    });
                    continue;
                }
                normalizedAllocations.push({
                    userId: alloc.user_id,
                    role: alloc.role,
                });
            }
            if (validationErrors.length > 0) {
                return res.status(400).json({
                    message: validationErrors,
                    status: false
                });
            }
            // Check for duplicate allocations (same survey + user combination)
            const existingAllocations = await allocationRepo.find({
                where: {
                    surveyId: survey_id,
                    userId: (0, typeorm_1.In)(userIds),
                },
            });
            const existingPairs = new Set(existingAllocations.map(a => `${a.surveyId}-${a.userId}`));
            const duplicates = [];
            for (const alloc of normalizedAllocations) {
                const key = `${survey_id}-${alloc.userId}`;
                if (existingPairs.has(key)) {
                    duplicates.push({
                        field: `user_id: ${alloc.userId}`,
                        message: `User ${alloc.userId} is already allocated to this survey`,
                    });
                }
            }
            if (duplicates.length > 0) {
                return res.status(400).json({
                    message: duplicates,
                    status: false
                });
            }
            // Create all allocations in a single transaction
            const createdAllocations = await data_source_1.AppDataSource.transaction(async (transactionalEntityManager) => {
                const transactionAllocationRepo = transactionalEntityManager.getRepository(SurveyAllocation_entity_1.SurveyAllocation);
                const created = [];
                for (const alloc of normalizedAllocations) {
                    const allocation = transactionAllocationRepo.create({
                        surveyId: survey_id,
                        userId: alloc.userId,
                        role: alloc.role,
                        status: SurveyAllocation_entity_1.SurveyAllocationStatus.Pending,
                    });
                    const saved = await transactionAllocationRepo.save(allocation);
                    created.push(saved);
                }
                return created;
            });
            // Send notifications to allocated users (without socket)
            try {
                const notificationRepo = data_source_1.AppDataSource.getRepository(Notification_entity_1.Notification);
                const surveyName = survey.name || 'Survey';
                const surveyLink = `${process.env.FRONTEND}/survey/${survey_id}`; // Frontend survey link
                const notifications = userIds.map(userId => {
                    return notificationRepo.create({
                        user_id: userId,
                        title: 'New Survey Assigned',
                        message: `You have been assigned to complete the survey: "${surveyName}". Click here to view: ${surveyLink}`,
                        type: constants_1.NotificationType.Allocation,
                    });
                });
                await notificationRepo.save(notifications);
            }
            catch (notificationError) {
                // Log error but don't fail the allocation
                console.error('Failed to send notifications:', notificationError);
            }
            // Send emails to allocated users
            try {
                const surveyName = survey.name || 'Survey';
                const surveyLink = `${process.env.FRONTEND}/survey/${survey_id}`;
                const subject = `New Survey Assigned: ${surveyName}`;
                // Create a map of userId to user for quick lookup
                const userMap = new Map(users.map(user => [user.user_id, user]));
                // Send emails to all allocated users
                const emailPromises = normalizedAllocations.map(async (alloc) => {
                    const user = userMap.get(alloc.userId);
                    if (user && user.email) {
                        try {
                            // Get user's display name
                            const userName = user.first_name
                                ? `${user.first_name}${user.last_name ? ' ' + user.last_name : ''}`
                                : (user.email ? user.email.split('@')[0] : 'User');
                            const emailHTML = (0, mailSend_1.generateSurveyAllocationEmailHTML)(surveyName, surveyLink, userName);
                            await (0, nodemailer_1.SendEmailTemplet)(user.email, subject, null, emailHTML);
                            return { userId: alloc.userId, email: user.email, status: 'sent' };
                        }
                        catch (error) {
                            console.error(`Failed to send email to ${user.email}:`, error);
                            return { userId: alloc.userId, email: user.email, status: 'failed', error: error.message };
                        }
                    }
                    return { userId: alloc.userId, email: null, status: 'skipped', reason: 'No email address' };
                });
                await Promise.all(emailPromises);
            }
            catch (emailError) {
                console.error('Failed to send emails:', emailError);
            }
            return res.status(201).json({
                message: 'Survey allocated successfully',
                status: true,
                data: {
                    survey_id,
                    allocations: createdAllocations,
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: error.message,
                status: false,
            });
        }
    }
    async getAllocationsBySurveyId(req, res) {
        try {
            const { surveyId } = req.params;
            const { role } = req.query;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const allocationRepo = data_source_1.AppDataSource.getRepository(SurveyAllocation_entity_1.SurveyAllocation);
            const survey = await getSurveyByIdScoped(surveyRepo, surveyId, req);
            if (!survey) {
                return res.status(403).json({
                    message: 'Survey not found or you do not have access',
                    status: false,
                });
            }
            // Build query
            const qb = allocationRepo
                .createQueryBuilder('allocation')
                .leftJoinAndSelect('allocation.user', 'user')
                .leftJoinAndSelect('allocation.survey', 'survey')
                .where('allocation.surveyId = :surveyId', { surveyId });
            // Filter by role if provided
            if (role) {
                if (!Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).includes(role)) {
                    return res.status(400).json({
                        message: `Invalid role. Must be one of: ${Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).join(', ')}`,
                        status: false,
                    });
                }
                qb.andWhere('allocation.role = :role', { role });
            }
            const allocations = await qb
                .orderBy('allocation.assignedAt', 'DESC')
                .getMany();
            return res.status(200).json({
                message: 'Allocations retrieved successfully',
                status: true,
                data: {
                    survey_id: surveyId,
                    allocations,
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: error.message,
                status: false,
            });
        }
    }
    async getAllSurveysWithAllocations(req, res) {
        try {
            const { role, survey_id } = req.query;
            const surveyRepo = data_source_1.AppDataSource.getRepository(Survey_entity_1.Survey);
            const allocationRepo = data_source_1.AppDataSource.getRepository(SurveyAllocation_entity_1.SurveyAllocation);
            // Build query for surveys
            const surveyQb = surveyRepo.createQueryBuilder('survey');
            // Filter by survey_id if provided
            if (survey_id) {
                surveyQb.andWhere('survey.id = :surveyId', { surveyId: survey_id });
            }
            const surveys = await surveyQb
                .orderBy('survey.createdAt', 'DESC')
                .getMany();
            // Build query for allocations
            const allocationQb = allocationRepo
                .createQueryBuilder('allocation')
                .leftJoinAndSelect('allocation.user', 'user')
                .leftJoinAndSelect('allocation.survey', 'survey');
            // Filter by role if provided
            if (role) {
                if (!Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).includes(role)) {
                    return res.status(400).json({
                        message: `Invalid role. Must be one of: ${Object.values(SurveyAllocation_entity_1.SurveyAllocationRole).join(', ')}`,
                        status: false,
                    });
                }
                allocationQb.andWhere('allocation.role = :role', { role });
            }
            // Filter by survey_id if provided
            if (survey_id) {
                allocationQb.andWhere('allocation.surveyId = :surveyId', { surveyId: survey_id });
            }
            const allocations = await allocationQb
                .orderBy('allocation.assignedAt', 'DESC')
                .getMany();
            // Group allocations by survey
            const allocationsBySurvey = allocations.reduce((acc, allocation) => {
                const surveyId = allocation.surveyId;
                if (!acc[surveyId]) {
                    acc[surveyId] = [];
                }
                acc[surveyId].push(allocation);
                return acc;
            }, {});
            // Combine surveys with their allocations
            const surveysWithAllocations = surveys.map(survey => ({
                ...survey,
                allocations: allocationsBySurvey[survey.id] || [],
            }));
            return res.status(200).json({
                message: 'Surveys with allocations retrieved successfully',
                status: true,
                data: {
                    surveys: surveysWithAllocations,
                },
            });
        }
        catch (error) {
            return res.status(500).json({
                success: false,
                message: error.message,
                status: false,
            });
        }
    }
}
exports.default = SurveyController;
const isAdmin = (req) => {
    return req.user?.role === constants_1.UserRole.Admin || (Array.isArray(req.user?.roles) && req.user.roles.includes(constants_1.UserRole.Admin));
};
const canManageSurvey = (req, survey) => {
    const userId = req.user?.user_id ? String(req.user.user_id) : null;
    return isAdmin(req) || (userId && survey.userId === userId);
};
const validateQuestionPayload = (payload, isUpdate = false) => {
    const errors = [];
    const normalized = {};
    if (!isUpdate || payload.title !== undefined) {
        if (!payload.title || String(payload.title).trim().length < 1) {
            errors.push({ field: 'title', message: 'Title is required' });
        }
        else {
            normalized.title = String(payload.title).trim();
        }
    }
    if (!isUpdate || payload.type !== undefined) {
        if (!Object.values(SurveyQuestion_entity_1.SurveyQuestionType).includes(payload.type)) {
            errors.push({
                field: 'type',
                message: 'Invalid question type',
            });
        }
        else {
            normalized.type = payload.type;
        }
    }
    if (!isUpdate || payload.required !== undefined) {
        normalized.required = Boolean(payload.required);
    }
    if (!isUpdate || payload.description !== undefined) {
        normalized.description = payload.description ?? null;
    }
    const needsOptions = [SurveyQuestion_entity_1.SurveyQuestionType.MultipleChoice, SurveyQuestion_entity_1.SurveyQuestionType.Checkbox];
    if (!isUpdate || payload.options !== undefined) {
        if (payload.options !== undefined) {
            if (needsOptions.includes(payload.type) || (isUpdate && needsOptions.includes(payload.type ?? normalized.type))) {
                if (!Array.isArray(payload.options) || payload.options.length === 0) {
                    errors.push({ field: 'options', message: 'Options required for this question type' });
                }
                else {
                    const trimmedOptions = payload.options.map((opt) => String(opt).trim()).filter((opt) => opt);
                    if (!trimmedOptions.length) {
                        errors.push({ field: 'options', message: 'Options cannot be empty' });
                    }
                    else {
                        normalized.options = Array.from(new Set(trimmedOptions));
                    }
                }
            }
            else {
                normalized.options = null;
            }
        }
    }
    if (!isUpdate || payload.order !== undefined) {
        if (payload.order !== undefined) {
            const parsedOrder = Number(payload.order);
            if (Number.isNaN(parsedOrder) || parsedOrder < 0) {
                errors.push({ field: 'order', message: 'Order must be a non-negative number' });
            }
            else {
                normalized.order = parsedOrder;
            }
        }
    }
    return { errors, normalized };
};
const validateAnswers = async (questions, answers) => {
    const errors = [];
    for (const question of questions) {
        const value = answers ? answers[question.id] : undefined;
        if (question.required && (value === undefined || value === null || value === '')) {
            errors.push({ field: question.id, message: 'Required question not answered' });
            continue;
        }
        if (value === undefined || value === null || value === '')
            continue;
        switch (question.type) {
            case SurveyQuestion_entity_1.SurveyQuestionType.ShortText:
            case SurveyQuestion_entity_1.SurveyQuestionType.LongText:
            case SurveyQuestion_entity_1.SurveyQuestionType.Date:
                if (typeof value !== 'string') {
                    errors.push({ field: question.id, message: 'Answer must be a string' });
                }
                break;
            case SurveyQuestion_entity_1.SurveyQuestionType.MultipleChoice:
                if (typeof value !== 'string') {
                    errors.push({ field: question.id, message: 'Answer must be a string' });
                    break;
                }
                if (question.options && !question.options.includes(value)) {
                    errors.push({ field: question.id, message: 'Answer must match one of the options' });
                }
                break;
            case SurveyQuestion_entity_1.SurveyQuestionType.Checkbox:
                if (!Array.isArray(value)) {
                    errors.push({ field: question.id, message: 'Answer must be an array of strings' });
                    break;
                }
                if (question.options) {
                    const invalid = value.some((v) => typeof v !== 'string' || !question.options.includes(v));
                    if (invalid) {
                        errors.push({ field: question.id, message: 'All answers must match provided options' });
                    }
                }
                break;
            case SurveyQuestion_entity_1.SurveyQuestionType.Rating:
                if (typeof value !== 'string') {
                    errors.push({ field: question.id, message: 'Answer must be a string rating (1-5)' });
                    break;
                }
                const rating = Number(value);
                if (Number.isNaN(rating) || rating < 1 || rating > 5) {
                    errors.push({ field: question.id, message: 'Rating must be between 1 and 5' });
                }
                break;
            case SurveyQuestion_entity_1.SurveyQuestionType.Likert:
                //
                break;
            default:
                errors.push({ field: question.id, message: 'Invalid question type' });
        }
    }
    return errors;
};
//# sourceMappingURL=SurveyController.js.map