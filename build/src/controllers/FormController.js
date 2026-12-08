"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Form_entity_1 = require("../entity/Form.entity");
const constants_1 = require("../util/constants");
const User_entity_1 = require("../entity/User.entity");
const UserForm_entity_1 = require("../entity/UserForm.entity");
const LearnerPlan_entity_1 = require("../entity/LearnerPlan.entity");
const nodemailer_1 = require("../util/nodemailer");
const aws_1 = require("../util/aws");
const organisationFilter_1 = require("../util/organisationFilter");
const Learner_entity_1 = require("../entity/Learner.entity");
class FormController {
    async CreateForm(req, res) {
        try {
            const { form_name, description, form_data, type, access_rights, enable_complete_function, completion_roles, set_request_signature, email_roles, other_emails } = req.body;
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            let data = {
                form_name,
                description,
                form_data,
                type,
                access_rights: access_rights || [],
                enable_complete_function: enable_complete_function || false,
                completion_roles: completion_roles || [],
                set_request_signature: set_request_signature || false,
                email_roles: email_roles || [],
                other_emails: other_emails || null
            };
            let findForm = await formRepository.findOne({ where: { form_name: form_name } });
            if (findForm) {
                return res.status(400).json({
                    message: "Form already exists",
                    status: false,
                });
            }
            const form = formRepository.create(data);
            // Link form to creator so getForms (org filter via form.users → userOrganisations) includes this form
            if (req.user?.user_id) {
                const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
                const creator = await userRepository.findOne({ where: { user_id: req.user.user_id } });
                if (creator)
                    form.users = [creator];
            }
            const savedForm = await formRepository.save(form);
            res.status(200).json({
                message: "Form created successfully",
                status: true,
                data: savedForm,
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
    async updateForm(req, res) {
        try {
            const id = parseInt(req.params.id);
            const { form_name, description, form_data, type, access_rights, enable_complete_function, completion_roles, set_request_signature, email_roles, other_emails } = req.body;
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const qb = formRepository.createQueryBuilder('form')
                .where('form.id = :id', { id });
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null) {
                    if (accessibleIds.length === 0) {
                        return res.status(403).json({
                            message: 'Form not found or you do not have access',
                            status: false,
                        });
                    }
                    qb.innerJoin('form.users', 'formUser')
                        .innerJoin('formUser.userOrganisations', 'uo')
                        .andWhere('uo.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                }
            }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form not found or you do not have access',
                    status: false,
                });
            }
            form.form_name = form_name || form.form_name;
            form.form_data = form_data || form.form_data;
            form.description = description ?? form.description;
            form.type = type || form.type;
            form.access_rights = access_rights !== undefined ? access_rights : form.access_rights;
            form.enable_complete_function = enable_complete_function !== undefined ? enable_complete_function : form.enable_complete_function;
            form.completion_roles = completion_roles !== undefined ? completion_roles : form.completion_roles;
            form.set_request_signature = set_request_signature !== undefined ? set_request_signature : form.set_request_signature;
            form.email_roles = email_roles !== undefined ? email_roles : form.email_roles;
            form.other_emails = other_emails !== undefined ? other_emails : form.other_emails;
            const updatedForm = await formRepository.save(form);
            return res.status(200).json({
                message: 'Form updated successfully',
                status: true,
                data: updatedForm,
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
    async getForm(req, res) {
        try {
            const id = parseInt(req.params.id);
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const qb = formRepository.createQueryBuilder('form')
                .where('form.id = :id', { id });
            // if (req.user) {
            //     const accessibleIds = await getAccessibleOrganisationIds(req.user, getScopeContext(req));
            //     if (accessibleIds !== null) {
            //         if (accessibleIds.length === 0) {
            //             return res.status(403).json({
            //                 message: 'Form not found or you do not have access',
            //                 status: false,
            //             });
            //         }
            //         qb.innerJoin('form.users', 'formUser')
            //             .innerJoin('formUser.userOrganisations', 'uo')
            //             .andWhere('uo.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
            //     }
            // }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form not found or you do not have access',
                    status: false,
                });
            }
            return res.status(200).json({
                message: 'Form retrieved successfully',
                status: true,
                data: form,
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
    async getForms(req, res) {
        try {
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const qb = formRepository.createQueryBuilder('form');
            if (req.query.keyword) {
                qb.andWhere("(form.form_name ILIKE :keyword)", { keyword: `%${req.query.keyword}%` });
            }
            if (req.query.user_id) {
                qb.innerJoin('form.users', 'user', 'user.user_id = :user_id', { user_id: req.query.user_id });
            }
            // Add organization filtering through form.users (User → UserOrganisation)
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null) {
                    if (accessibleIds.length === 0) {
                        return res.status(200).json({
                            message: 'Form retrieved successfully',
                            status: true,
                            data: [],
                            ...(req.query.meta === "true" && {
                                meta_data: {
                                    page: req.pagination.page,
                                    items: 0,
                                    page_size: req.pagination.limit,
                                    pages: 0
                                }
                            })
                        });
                    }
                    // Join with users and filter by organization
                    if (!req.query.user_id) {
                        qb.innerJoin('form.users', 'formUser')
                            .leftJoin('formUser.userOrganisations', 'userOrganisation')
                            .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                    }
                    else {
                        qb.leftJoin('user.userOrganisations', 'userOrganisation')
                            .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                    }
                }
                const centreAdminUserIds = await (0, organisationFilter_1.getAccessibleCentreAdminUserIds)(req.user);
                if (centreAdminUserIds !== null) {
                    if (centreAdminUserIds.length === 0) {
                        return res.status(200).json({
                            message: 'Form retrieved successfully',
                            status: true,
                            data: [],
                            ...(req.query.meta === "true" && {
                                meta_data: { page: req.pagination.page, items: 0, page_size: req.pagination.limit, pages: 0 }
                            })
                        });
                    }
                    if (req.query.user_id) {
                        qb.andWhere('user.user_id IN (:...centreAdminUserIds)', { centreAdminUserIds });
                    }
                    else {
                        qb.innerJoin('form.users', 'formUserCentre')
                            .andWhere('formUserCentre.user_id IN (:...centreAdminUserIds)', { centreAdminUserIds });
                    }
                }
            }
            const [forms, count] = await qb
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .orderBy(`form.created_at`, "DESC")
                .getManyAndCount();
            return res.status(200).json({
                message: 'Form retrieved successfully',
                status: true,
                data: forms,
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
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async deleteForm(req, res) {
        try {
            const id = parseInt(req.params.id);
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const qb = formRepository.createQueryBuilder('form')
                .where('form.id = :id', { id });
            if (req.user) {
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, (0, organisationFilter_1.getScopeContext)(req));
                if (accessibleIds !== null) {
                    if (accessibleIds.length === 0) {
                        return res.status(403).json({
                            message: 'Form not found or you do not have access',
                            status: false,
                        });
                    }
                    qb.innerJoin('form.users', 'formUser')
                        .innerJoin('formUser.userOrganisations', 'uo')
                        .andWhere('uo.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                }
            }
            const form = await qb.getOne();
            if (!form) {
                return res.status(403).json({
                    message: 'Form not found or you do not have access',
                    status: false,
                });
            }
            await formRepository.remove(form);
            return res.status(200).json({
                message: 'Form deleted successfully',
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
    async addUsersToForm(req, res) {
        const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
        const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
        const learnerRepository = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
        const form_id = parseInt(req.params.id);
        const { user_ids, assign } = req.body;
        try {
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            const form = await formRepository
                .createQueryBuilder('form')
                .leftJoinAndSelect('form.users', 'user')
                .select([
                'form.id',
                'form.form_name',
                'form.form_data',
                'form.description',
                'form.created_at',
                'form.type',
                'form.updated_at',
                'user.user_id',
                'user.user_name',
                'user.email'
            ])
                .where('form.id = :form_id', { form_id })
                .getOne();
            if (!form) {
                return res.status(404).json({
                    message: 'Form not found',
                    status: false
                });
            }
            let usersToAdd = [];
            if (user_ids) {
                const requestedIds = (Array.isArray(user_ids) ? user_ids : [user_ids])
                    .map((id) => Number(id))
                    .filter((id) => !isNaN(id));
                const accessibleUserIds = req.user ? await (0, organisationFilter_1.getAccessibleUserIds)(req.user, scopeContext) : null;
                const allowedIds = Array.isArray(accessibleUserIds)
                    ? requestedIds.filter((id) => accessibleUserIds.includes(id))
                    : requestedIds;
                if (allowedIds.length === 0) {
                    return res.status(403).json({
                        message: 'You can only add users or learners assigned to your organisation or centre',
                        status: false,
                    });
                }
                usersToAdd = await userRepository.findByIds(allowedIds);
                if (!usersToAdd.length) {
                    return res.status(404).json({
                        message: 'Users not found',
                        status: false,
                    });
                }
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
                        message: 'Invalid assign value',
                        status: false,
                    });
                }
                // Dedicated learner scope path: includes learners based on learner org/centre scope.
                if (assignValue === "All Learner") {
                    const learnerQb = learnerRepository
                        .createQueryBuilder("learner")
                        .leftJoinAndSelect("learner.user_id", "user");
                    if (req.user) {
                        await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, "learner", { scopeContext });
                    }
                    const learnersInScope = await learnerQb.getMany();
                    usersToAdd = learnersInScope
                        .map((l) => l.user_id)
                        .filter((u) => !!u && !!u.user_id);
                }
                else {
                    const targetRole = roleMap[assignValue];
                    const accessibleUserIds = req.user ? await (0, organisationFilter_1.getAccessibleUserIds)(req.user, scopeContext) : null;
                    const qb = userRepository
                        .createQueryBuilder("user")
                        .select(["user.user_id", "user.roles"]);
                    if (Array.isArray(accessibleUserIds)) {
                        if (accessibleUserIds.length === 0) {
                            usersToAdd = [];
                        }
                        else {
                            qb.where("user.user_id IN (:...userIds)", { userIds: accessibleUserIds });
                        }
                    }
                    if (targetRole === null) {
                        qb.andWhere("NOT :adminRole = ANY(user.roles)", { adminRole: constants_1.UserRole.Admin });
                    }
                    else {
                        qb.andWhere(":role = ANY(user.roles)", { role: targetRole });
                    }
                    if (!Array.isArray(accessibleUserIds) || accessibleUserIds.length > 0) {
                        usersToAdd = await qb.getMany();
                    }
                }
            }
            const usersToAddFiltered = usersToAdd.filter(user => !form.users.some(existingUser => existingUser.user_id === user.user_id));
            form.users = [...(form?.users || []), ...usersToAddFiltered];
            await formRepository.save(form);
            return res.status(200).json({
                message: 'Users added to form successfully',
                status: true,
                form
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
    async createUserFormData(req, res) {
        try {
            const userFormRepository = data_source_1.AppDataSource.getRepository(UserForm_entity_1.UserForm);
            const { form_id, form_data, user_id, submit, learner_plan_id } = req.body;
            if (!form_id || !form_data) {
                return res.status(400).json({
                    message: 'Form ID and form data are required',
                    status: false,
                });
            }
            let parsedFormData;
            try {
                parsedFormData = typeof form_data === 'string' ? JSON.parse(form_data) : form_data;
            }
            catch (error) {
                return res.status(400).json({
                    message: 'Invalid form data format',
                    status: false,
                });
            }
            // Handle file uploads dynamically
            let formFiles = [];
            if (req.files) {
                // Handle both array and object formats from multer
                if (Array.isArray(req.files)) {
                    // Single field with multiple files
                    if (req.files.length > 0) {
                        try {
                            const uploadedFiles = await (0, aws_1.uploadMultipleFilesToS3)(req.files, "UserFormFiles");
                            const filesData = uploadedFiles.map((file, index) => ({
                                file_key: req.files[index].fieldname,
                                file_name: req.files[index].originalname,
                                file_size: req.files[index].size,
                                file_url: file.url,
                                s3_key: file.key,
                                uploaded_at: new Date()
                            }));
                            formFiles.push({
                                field_name: 'files', // default field name
                                files: filesData
                            });
                        }
                        catch (uploadError) {
                            console.error('Error uploading files:', uploadError);
                            return res.status(500).json({
                                message: 'Failed to upload files',
                                status: false,
                                error: uploadError.message
                            });
                        }
                    }
                }
                else if (typeof req.files === 'object') {
                    // Multiple fields with files
                    const filesObject = req.files;
                    for (const [fieldName, fileArray] of Object.entries(filesObject)) {
                        if (fileArray && fileArray.length > 0) {
                            try {
                                const uploadedFiles = await (0, aws_1.uploadMultipleFilesToS3)(fileArray, "UserFormFiles");
                                const filesData = uploadedFiles.map((file, index) => ({
                                    file_key: fileArray[index].fieldname,
                                    file_name: fileArray[index].originalname,
                                    file_size: fileArray[index].size,
                                    file_url: file.url,
                                    s3_key: file.key,
                                    uploaded_at: new Date()
                                }));
                                formFiles.push({
                                    field_name: fieldName,
                                    files: filesData
                                });
                            }
                            catch (uploadError) {
                                console.error(`Error uploading files for field ${fieldName}:`, uploadError);
                                return res.status(500).json({
                                    message: `Failed to upload files for field ${fieldName}`,
                                    status: false,
                                    error: uploadError.message
                                });
                            }
                        }
                    }
                }
            }
            // If learner_plan_id provided, ensure learner plan is in scope
            if (learner_plan_id && req.user) {
                const learnerPlanRepo = data_source_1.AppDataSource.getRepository(LearnerPlan_entity_1.LearnerPlan);
                const plan = await learnerPlanRepo.findOne({
                    where: { learner_plan_id: Number(learner_plan_id) },
                    relations: ['learners'],
                });
                if (plan?.learners?.length) {
                    const learnerIds = plan.learners.map((l) => l.learner_id);
                    const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                    const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id IN (:...ids)', { ids: learnerIds });
                    await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                    if ((await learnerQb.getCount()) === 0) {
                        return res.status(403).json({
                            message: 'You do not have access to this learner plan',
                            status: false,
                        });
                    }
                }
            }
            // Find existing form or create new one
            let userForm = await userFormRepository.findOne({
                where: {
                    user: { user_id: user_id || req.user.user_id },
                    form: { id: form_id }
                },
                relations: ['user', 'form']
            });
            // learners cannot modify when locked
            const actingUserId = user_id || req.user.user_id;
            const isLearnerActingOnSelf = !user_id || user_id === req.user.user_id;
            if (userForm && userForm.is_locked && isLearnerActingOnSelf) {
                return res.status(403).json({
                    message: 'Form is locked and cannot be edited. Contact trainer/admin to unlock.',
                    status: false,
                });
            }
            if (userForm) {
                // Update existing form
                userForm.form_data = parsedFormData;
                userForm.form_files = formFiles.length > 0 ? formFiles : userForm.form_files;
                if (learner_plan_id) {
                    userForm.learner_plan = { learner_plan_id: Number(learner_plan_id) };
                }
            }
            else {
                // Create new form
                userForm = userFormRepository.create({
                    user: { user_id: user_id || req.user.user_id },
                    form: { id: form_id },
                    form_data: parsedFormData,
                    form_files: formFiles.length > 0 ? formFiles : null,
                    ...(learner_plan_id ? { learner_plan: { learner_plan_id: Number(learner_plan_id) } } : {})
                });
            }
            // If submit, lock the form for this learner
            if (submit === true || submit === 'true') {
                userForm.is_locked = true;
                userForm.locked_at = new Date();
                userForm.locked_by = { user_id: actingUserId };
            }
            const savedForm = await userFormRepository.save(userForm);
            // Fetch complete form with relations for response
            const completeForm = await userFormRepository.findOne({
                where: { id: savedForm.id },
                relations: ['user', 'form']
            });
            return res.status(200).json({
                message: "User's form saved successfully",
                status: true,
                data: {
                    id: completeForm.id,
                    form_data: completeForm.form_data,
                    form_files: completeForm.form_files,
                    total_files: formFiles.reduce((total, field) => total + field.files.length, 0),
                    file_fields: formFiles.map(field => ({
                        field_name: field.field_name,
                        file_count: field.files.length
                    })),
                    created_at: completeForm.created_at,
                    updated_at: completeForm.updated_at,
                    is_locked: completeForm.is_locked,
                    locked_at: completeForm.locked_at,
                    locked_by_user_id: completeForm.locked_by ? completeForm.locked_by.user_id : null
                }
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
    async lockUserForm(req, res) {
        try {
            const userFormRepository = data_source_1.AppDataSource.getRepository(UserForm_entity_1.UserForm);
            const { formId, userId } = req.params;
            let userForm = await userFormRepository.findOne({
                where: { user: { user_id: Number(userId) }, form: { id: Number(formId) } },
                relations: ['user', 'form']
            });
            if (!userForm) {
                return res.status(404).json({ message: 'User form not found', status: false });
            }
            userForm.is_locked = true;
            userForm.locked_at = new Date();
            userForm.locked_by = { user_id: req.user.user_id };
            await userFormRepository.save(userForm);
            return res.status(200).json({ message: 'Form locked successfully', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    async unlockUserForm(req, res) {
        try {
            const userFormRepository = data_source_1.AppDataSource.getRepository(UserForm_entity_1.UserForm);
            const { formId, userId } = req.params;
            const { reason } = req.body || {};
            let userForm = await userFormRepository.findOne({
                where: { user: { user_id: Number(userId) }, form: { id: Number(formId) } },
                relations: ['user', 'form']
            });
            if (!userForm) {
                return res.status(404).json({ message: 'User form not found', status: false });
            }
            userForm.is_locked = false;
            userForm.unlocked_at = new Date();
            userForm.unlocked_by = { user_id: req.user.user_id };
            userForm.unlock_reason = reason || null;
            await userFormRepository.save(userForm);
            return res.status(200).json({ message: 'Form unlocked successfully', status: true });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal Server Error', status: false, error: error.message });
        }
    }
    async getUserFormData(req, res) {
        try {
            const userFormRepository = data_source_1.AppDataSource.getRepository(UserForm_entity_1.UserForm);
            const id = req.params.id;
            const user_id = req.query.user_id;
            let userForm = await userFormRepository.findOne({ where: { user: { user_id }, form: { id } }, relations: ['form', 'locked_by', 'unlocked_by'] });
            if (!userForm) {
                return res.status(404).json({
                    message: 'User form not found',
                    status: false,
                });
            }
            if (userForm) {
                let form_data = typeof userForm.form_data === 'string'
                    ? JSON.parse(userForm.form_data)
                    : userForm.form_data;
                let form_files = userForm.form_files || [];
                for (const group of form_files) {
                    if (group.files && group.files.length > 0) {
                        for (const file of group.files) {
                            form_data[file.file_key] = file.file_url;
                        }
                    }
                }
            }
            return res.status(200).json({
                message: 'User form fetch successfully',
                status: true,
                data: userForm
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
    async getUserForms(req, res) {
        try {
            const userFormRepository = data_source_1.AppDataSource.getRepository(UserForm_entity_1.UserForm);
            const qb = userFormRepository.createQueryBuilder('user_form')
                .innerJoinAndSelect('user_form.user', 'user')
                .innerJoinAndSelect('user_form.form', 'form')
                .leftJoinAndSelect('user_form.locked_by', 'locked_by')
                .leftJoinAndSelect('user_form.unlocked_by', 'unlocked_by')
                // Join learner and user_course
                .leftJoin('learner', 'learner', 'learner.user_id = user.user_id')
                .leftJoin('user_course', 'uc', 'uc.learner_id = learner.learner_id')
                .select([
                'user_form.id',
                'user_form.form_data',
                'user_form.created_at',
                'user_form.updated_at',
                'user_form.is_locked',
                'user_form.locked_at',
                'user_form.unlocked_at',
                'user_form.unlock_reason',
                'user.user_name',
                'user.email',
                'user.user_id',
                'form.id',
                'form.form_name',
                'form.description',
                'form.form_data',
                'form.type',
                'form.created_at',
                'form.updated_at',
                'user_form.form_files',
                'user_form.user_id',
                'locked_by.user_id',
                'locked_by.user_name',
                'unlocked_by.user_id',
                'unlocked_by.user_name'
            ]);
            // Organisation + centre scope (same pattern as getForms)
            if (req.user) {
                const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
                const accessibleIds = await (0, organisationFilter_1.getAccessibleOrganisationIds)(req.user, scopeContext);
                if (accessibleIds !== null) {
                    if (accessibleIds.length === 0) {
                        return res.status(200).json({
                            message: 'User Form retrieved successfully',
                            status: true,
                            data: [],
                            ...(req.query.meta === "true" && {
                                meta_data: {
                                    page: req.pagination.page,
                                    items: 0,
                                    page_size: req.pagination.limit,
                                    pages: 0,
                                },
                            }),
                        });
                    }
                    qb.innerJoin('form.users', 'formUser')
                        .leftJoin('formUser.userOrganisations', 'userOrganisation')
                        .andWhere('userOrganisation.organisation_id IN (:...orgIds)', { orgIds: accessibleIds });
                }
                const centreAdminUserIds = await (0, organisationFilter_1.getAccessibleCentreAdminUserIds)(req.user);
                if (centreAdminUserIds !== null) {
                    if (centreAdminUserIds.length === 0) {
                        return res.status(200).json({
                            message: 'User Form retrieved successfully',
                            status: true,
                            data: [],
                            ...(req.query.meta === "true" && {
                                meta_data: {
                                    page: req.pagination.page,
                                    items: 0,
                                    page_size: req.pagination.limit,
                                    pages: 0,
                                },
                            }),
                        });
                    }
                    qb.innerJoin('form.users', 'formUserCentre')
                        .andWhere('formUserCentre.user_id IN (:...centreAdminUserIds)', { centreAdminUserIds });
                }
            }
            if (req.query.keyword) {
                qb.andWhere("(form.form_name ILIKE :keyword OR user.user_name ILIKE :keyword)", { keyword: `%${req.query.keyword}%` });
            }
            if (req.user && (0, organisationFilter_1.resolveUserRole)(req.user) === constants_1.UserRole.Trainer) {
                qb.andWhere('uc.trainer_id = :trainer_id', { trainer_id: req.user.user_id });
            }
            const [forms, count] = await qb
                .skip(Number(req.pagination.skip))
                .take(Number(req.pagination.limit))
                .orderBy('user_form.created_at', 'DESC')
                .getManyAndCount();
            return res.status(200).json({
                message: 'User Form retrieved successfully',
                status: true,
                data: forms,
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
                message: 'Internal Server Error',
                status: false,
                error: error.message,
            });
        }
    }
    async sendFormAssignmentEmail(req, res) {
        try {
            const { form_id, user_ids, assign } = req.body;
            if (!form_id) {
                return res.status(400).json({
                    message: 'Form ID is required',
                    status: false,
                });
            }
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            // Get form details
            const form = await formRepository.findOne({
                where: { id: form_id },
                relations: ['users']
            });
            if (!form) {
                return res.status(404).json({
                    message: 'Form not found',
                    status: false
                });
            }
            // Handle PDF upload if provided
            let pdfAttachment = null;
            if (req.file) {
                const uploadedFile = await (0, aws_1.uploadToS3)(req.file, "FormPDF");
                pdfAttachment = {
                    filename: req.file.originalname,
                    path: uploadedFile.url,
                    contentType: 'application/pdf'
                };
            }
            // which users to send emails to
            let targetUsers = [];
            if (user_ids && Array.isArray(user_ids)) {
                // Send to specific users
                targetUsers = await userRepository
                    .createQueryBuilder("user")
                    .where("user.user_id IN (:...user_ids)", { user_ids })
                    .getMany();
            }
            else if (assign) {
                // Send to users by role
                const roleMap = {
                    "All": null,
                    "All Learner": constants_1.UserRole.Learner,
                    "All Trainer": constants_1.UserRole.Trainer,
                    "All Employer": constants_1.UserRole.Employer,
                    "All IQA": constants_1.UserRole.IQA,
                    "All LIQA": constants_1.UserRole.LIQA,
                    "All EQA": constants_1.UserRole.EQA
                };
                if (assign in roleMap) {
                    if (assign === "All") {
                        targetUsers = await userRepository
                            .createQueryBuilder("user")
                            .where("NOT :role = ANY(user.roles)", { role: constants_1.UserRole.Admin })
                            .getMany();
                    }
                    else {
                        targetUsers = await userRepository
                            .createQueryBuilder("user")
                            .where(":role = ANY(user.roles)", { role: roleMap[assign] })
                            .getMany();
                    }
                }
            }
            else if (form.email_roles && form.email_roles.length > 0) {
                // Send to users based on form's email roles configuration
                const roleMapping = {
                    [Form_entity_1.FormAccessRole.MasterAdmin]: [constants_1.UserRole.Admin],
                    [Form_entity_1.FormAccessRole.Admin]: [constants_1.UserRole.Admin],
                    [Form_entity_1.FormAccessRole.Trainer]: [constants_1.UserRole.Trainer],
                    [Form_entity_1.FormAccessRole.IQA]: [constants_1.UserRole.IQA],
                    [Form_entity_1.FormAccessRole.EQA]: [constants_1.UserRole.EQA],
                    [Form_entity_1.FormAccessRole.Employer]: [constants_1.UserRole.Employer],
                    [Form_entity_1.FormAccessRole.Learner]: [constants_1.UserRole.Learner]
                };
                for (const role of form.email_roles) {
                    const mappedRoles = roleMapping[role] || [];
                    for (const mappedRole of mappedRoles) {
                        const users = await userRepository
                            .createQueryBuilder("user")
                            .where(":role = ANY(user.roles)", { role: mappedRole })
                            .select(['user.user_id', 'user.email', 'user.user_name', 'user.first_name', 'user.last_name'])
                            .getMany();
                        targetUsers = [...targetUsers, ...users];
                    }
                }
                // Remove duplicates
                targetUsers = targetUsers.filter((user, index, self) => index === self.findIndex(u => u.email === user.email));
            }
            else {
                console.log("nothing");
                //targetUsers = form.users;
            }
            if (!targetUsers.length) {
                return res.status(400).json({
                    message: 'No users found to send emails to',
                    status: false
                });
            }
            // Prepare email content
            const subject = `New Form Assignment: ${form.form_name}`;
            const defaultMessage = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Form Assignment Notification</h2>
                    <p>You have been assigned a new form to complete:</p>
                    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="margin: 0; color: #2c3e50;">${form.form_name}</h3>
                        ${form.description ? `<p style="margin: 10px 0 0 0; color: #666;">${form.description}</p>` : ''}
                    </div>
                    <p>Please log in to the system to access and complete the form.</p>
                    <p style="margin-top: 30px;">
                        <a href="${process.env.FRONTEND}" style="background-color: #3498db; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Access Form</a>
                    </p>
                    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                    <p style="font-size: 12px; color: #666;">
                        This is an automated message from the Locker system. Please do not reply to this email.
                    </p>
                </div>
            `;
            // Send emails to all target users
            const emailPromises = targetUsers.map(async (user) => {
                try {
                    const attachments = pdfAttachment ? [pdfAttachment] : undefined;
                    await (0, nodemailer_1.SendEmailTemplet)(user.email, subject, null, defaultMessage, attachments);
                    return { user_id: user.user_id, email: user.email, status: 'sent' };
                }
                catch (error) {
                    console.error(`Failed to send email to ${user.email}:`, error);
                    return { user_id: user.user_id, email: user.email, status: 'failed', error: error.message };
                }
            });
            // Handle direct emails from other_emails field if form has email roles configured
            let directEmailPromises = [];
            if (form.email_roles && form.email_roles.length > 0 || form.other_emails) {
                const directEmails = form.other_emails.split(',').map(email => email.trim()).filter(email => email);
                directEmailPromises = directEmails.map(async (email) => {
                    try {
                        await (0, nodemailer_1.SendEmailTemplet)(email, subject, null, defaultMessage);
                        return { email, status: 'sent' };
                    }
                    catch (error) {
                        console.error(`Failed to send email to ${email}:`, error);
                        return { email, status: 'failed', error: error.message };
                    }
                });
            }
            // Execute all email promises
            const allEmailPromises = [...emailPromises, ...directEmailPromises];
            const allEmailResults = await Promise.all(allEmailPromises);
            const emailResults = allEmailResults.slice(0, emailPromises.length);
            const directEmailResults = allEmailResults.slice(emailPromises.length);
            const successCount = emailResults.filter(result => result.status === 'sent').length;
            const failureCount = emailResults.filter(result => result.status === 'failed').length;
            const directSuccessCount = directEmailResults.filter(result => result.status === 'sent').length;
            const directFailureCount = directEmailResults.filter(result => result.status === 'failed').length;
            const totalSuccess = successCount + directSuccessCount;
            const totalFailure = failureCount + directFailureCount;
            const totalRecipients = targetUsers.length + directEmailResults.length;
            return res.status(200).json({
                message: `Form assignment emails processed. ${totalSuccess} sent successfully, ${totalFailure} failed.`,
                status: true,
                data: {
                    form_id,
                    form_name: form.form_name,
                    total_recipients: totalRecipients,
                    successful_sends: totalSuccess,
                    failed_sends: totalFailure,
                    role_based_recipients: targetUsers.length,
                    direct_email_recipients: directEmailResults.length,
                    email_results: emailResults,
                    direct_email_results: directEmailResults,
                    pdf_attached: !!pdfAttachment
                }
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
    async getFormOptions(req, res) {
        try {
            const options = {
                access_roles: Object.values(Form_entity_1.FormAccessRole),
                form_types: Object.values(Form_entity_1.FormType)
            };
            return res.status(200).json({
                message: 'Form options fetched successfully',
                status: true,
                data: options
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
exports.default = FormController;
//# sourceMappingURL=FormController.js.map