"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LearnerPlanDocumentController = void 0;
const data_source_1 = require("../data-source");
const LearnerPlanDocument_entity_1 = require("../entity/LearnerPlanDocument.entity");
const LearnerPlan_entity_1 = require("../entity/LearnerPlan.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const Form_entity_1 = require("../entity/Form.entity");
const aws_1 = require("../util/aws");
const organisationFilter_1 = require("../util/organisationFilter");
async function assertLearnerPlanInScope(learnerPlanId, req, res) {
    const learnerPlanRepository = data_source_1.AppDataSource.getRepository(LearnerPlan_entity_1.LearnerPlan);
    const plan = await learnerPlanRepository.findOne({
        where: { learner_plan_id: learnerPlanId },
        relations: ['learners'],
    });
    if (!plan) {
        res.status(404).json({ message: 'Learner plan not found', status: false });
        return null;
    }
    if (req.user && plan.learners?.length) {
        const learnerIds = plan.learners.map((l) => l.learner_id);
        const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
        const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id IN (:...ids)', { ids: learnerIds });
        await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
        if ((await learnerQb.getCount()) === 0) {
            res.status(403).json({ message: 'You do not have access to this learner plan', status: false });
            return null;
        }
    }
    return plan;
}
class LearnerPlanDocumentController {
    /** Returns learner plan if in scope; sends 403/404 and returns null otherwise. */
    async createDocument(req, res) {
        try {
            const { learner_plan_id, name, description, who, file_type, upload_type, form_id, signature_roles // Array of required signature roles
             } = req.body;
            // Validate required fields
            if (!learner_plan_id || !name || !who || !file_type || !upload_type) {
                return res.status(400).json({
                    message: 'Learner plan ID, name, who, file_type, and upload_type are required',
                    status: false,
                });
            }
            const documentRepository = data_source_1.AppDataSource.getRepository(LearnerPlanDocument_entity_1.LearnerPlanDocument);
            const learnerPlanRepository = data_source_1.AppDataSource.getRepository(LearnerPlan_entity_1.LearnerPlan);
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            const signatureRepository = data_source_1.AppDataSource.getRepository(LearnerPlanDocument_entity_1.LearnerPlanDocumentSignature);
            const learnerPlan = await learnerPlanRepository.findOne({
                where: { learner_plan_id }
            });
            if (!learnerPlan) {
                return res.status(404).json({
                    message: 'Learner plan not found',
                    status: false,
                });
            }
            let documentData = {
                learner_plan: learnerPlan,
                name,
                description: description || '',
                who: who,
                file_type: file_type,
                upload_type: upload_type,
                created_by: req.user.user_id
            };
            // Handle file uploads
            if (upload_type === LearnerPlanDocument_entity_1.DocumentUploadType.FileUpload) {
                if (!req.files || req.files.length === 0) {
                    return res.status(400).json({
                        message: "Files are required for file upload type",
                        status: false
                    });
                }
                const uploadedFiles = await (0, aws_1.uploadMultipleFilesToS3)(req.files, "LearnerPlanDocument");
                const files = req.files;
                const filesData = uploadedFiles.map((file, index) => ({
                    file_name: files[index].originalname,
                    file_size: files[index].size,
                    file_url: file.url,
                    s3_key: file.key,
                    uploaded_at: new Date()
                }));
                documentData.uploaded_files = filesData;
            }
            else if (upload_type === LearnerPlanDocument_entity_1.DocumentUploadType.FormSelection) {
                if (!form_id) {
                    return res.status(400).json({
                        message: "Form ID is required for form selection type",
                        status: false
                    });
                }
                const form = await formRepository.findOne({ where: { id: form_id } });
                if (!form) {
                    return res.status(404).json({
                        message: 'Form not found',
                        status: false,
                    });
                }
                documentData.selected_form = form;
            }
            // Create document
            const document = documentRepository.create(documentData);
            const savedDocument = await documentRepository.save(document);
            // Type assertion to ensure savedDocument is treated as single entity
            const singleDocument = savedDocument;
            // Create signature requirements
            if (signature_roles && Array.isArray(signature_roles)) {
                const signatures = signature_roles.map((role) => signatureRepository.create({
                    document: singleDocument,
                    role: role,
                    is_required: true,
                    is_signed: false,
                    is_requested: false
                }));
                await signatureRepository.save(signatures);
            }
            // Fetch complete document with relations
            const completeDocument = await documentRepository.findOne({
                where: { document_id: singleDocument.document_id },
                relations: ['learner_plan', 'selected_form', 'created_by', 'signatures']
            });
            return res.status(200).json({
                message: 'Document created successfully',
                status: true,
                data: completeDocument,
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
    async getDocumentsByLearnerPlan(req, res) {
        try {
            const { learner_plan_id } = req.params;
            if (!learner_plan_id) {
                return res.status(400).json({
                    message: 'Learner plan ID is required',
                    status: false,
                });
            }
            //const plan = await assertLearnerPlanInScope(parseInt(learner_plan_id, 10), req, res);
            //if (!plan) return;
            const documentRepository = data_source_1.AppDataSource.getRepository(LearnerPlanDocument_entity_1.LearnerPlanDocument);
            const documents = await documentRepository.find({
                where: { learner_plan: { learner_plan_id: parseInt(learner_plan_id) } },
                relations: ['learner_plan', 'selected_form', 'created_by', 'signatures', 'signatures.signed_by', 'signatures.requested_by'],
                order: { created_at: 'DESC' }
            });
            return res.status(200).json({
                message: 'Documents fetched successfully',
                status: true,
                data: documents,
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
    async getDocumentOptions(req, res) {
        try {
            const formRepository = data_source_1.AppDataSource.getRepository(Form_entity_1.Form);
            // Get all forms for selection
            const forms = await formRepository.find({
                select: ['id', 'form_name', 'description', 'type']
            });
            const options = {
                who_options: Object.values(LearnerPlanDocument_entity_1.DocumentWho),
                file_types: Object.values(LearnerPlanDocument_entity_1.DocumentFileType),
                upload_types: Object.values(LearnerPlanDocument_entity_1.DocumentUploadType),
                signature_roles: Object.values(LearnerPlanDocument_entity_1.SignatureRole),
                available_forms: forms
            };
            return res.status(200).json({
                message: 'Document options fetched successfully',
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
    async updateSignature(req, res) {
        try {
            const { signature_id } = req.params;
            const { is_signed, is_requested } = req.body;
            if (!signature_id) {
                return res.status(400).json({
                    message: 'Signature ID is required',
                    status: false,
                });
            }
            const signatureRepository = data_source_1.AppDataSource.getRepository(LearnerPlanDocument_entity_1.LearnerPlanDocumentSignature);
            const signature = await signatureRepository.findOne({
                where: { signature_id: parseInt(signature_id) },
                relations: ['document', 'document.learner_plan', 'document.learner_plan.learners', 'signed_by', 'requested_by']
            });
            if (!signature) {
                return res.status(404).json({
                    message: 'Signature not found',
                    status: false,
                });
            }
            const lp = signature.document?.learner_plan;
            if (lp && req.user && lp.learners?.length) {
                const learnerIds = lp.learners.map((l) => l.learner_id);
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id IN (:...ids)', { ids: learnerIds });
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if ((await learnerQb.getCount()) === 0) {
                    return res.status(403).json({ message: 'You do not have access to this learner plan', status: false });
                }
            }
            // Update signature checkboxes
            if (is_signed !== undefined) {
                signature.is_signed = is_signed;
                if (is_signed) {
                    signature.signed_by = { user_id: req.user.user_id };
                    signature.signed_date = new Date();
                }
                else {
                    signature.signed_by = null;
                    signature.signed_date = null;
                }
            }
            if (is_requested !== undefined) {
                signature.is_requested = is_requested;
                if (is_requested) {
                    signature.requested_by = { user_id: req.user.user_id };
                    signature.requested_date = new Date();
                }
                else {
                    signature.requested_by = null;
                    signature.requested_date = null;
                }
            }
            const updatedSignature = await signatureRepository.save(signature);
            // Fetch updated signature with relations
            const completeSignature = await signatureRepository.findOne({
                where: { signature_id: updatedSignature.signature_id },
                relations: ['document', 'signed_by', 'requested_by']
            });
            return res.status(200).json({
                message: 'Signature updated successfully',
                status: true,
                data: completeSignature,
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
    async deleteDocument(req, res) {
        try {
            const { document_id } = req.params;
            if (!document_id) {
                return res.status(400).json({
                    message: 'Document ID is required',
                    status: false,
                });
            }
            const documentRepository = data_source_1.AppDataSource.getRepository(LearnerPlanDocument_entity_1.LearnerPlanDocument);
            const document = await documentRepository.findOne({
                where: { document_id: parseInt(document_id) },
            });
            if (!document) {
                return res.status(404).json({
                    message: 'Document not found',
                    status: false,
                });
            }
            await documentRepository.remove(document);
            return res.status(200).json({
                message: 'Document deleted successfully',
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
exports.LearnerPlanDocumentController = LearnerPlanDocumentController;
//# sourceMappingURL=LearnerPlanDocumentController.js.map