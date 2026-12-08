"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AcknowledgementController = void 0;
const data_source_1 = require("../data-source");
const Acknowledgement_entity_1 = require("../entity/Acknowledgement.entity");
const aws_1 = require("../util/aws");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class AcknowledgementController {
    // POST /acknowledgement → Add new acknowledgement (organisation_id stored for filtering)
    async create(req, res) {
        try {
            const { message, fileUrl, organisation_id: bodyOrgId } = req.body;
            const scopeContext = (0, organisationFilter_1.getScopeContext)(req);
            let organisationId = bodyOrgId != null ? Number(bodyOrgId) : (scopeContext?.organisationId ?? null);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({ status: false, message: 'organisation_id is required (body or query/header X-Organisation-Id)' });
            }
            if (req.user && !(await (0, organisationFilter_1.canAccessOrganisation)(req.user, organisationId, scopeContext))) {
                return res.status(403).json({ status: false, message: 'You do not have access to this organisation' });
            }
            let filePath = null;
            let fileName = null;
            if (req.file) {
                const uploadedFile = await (0, aws_1.uploadToS3)(req.file, "Acknowledgement");
                fileName = uploadedFile ? req.file?.originalname || null : null;
                filePath = uploadedFile ? uploadedFile.url : null;
            }
            const repo = data_source_1.AppDataSource.getRepository(Acknowledgement_entity_1.Acknowledgement);
            const entity = repo.create({
                message: message || null,
                fileName,
                filePath,
                fileUrl: fileUrl || null,
                organisation_id: organisationId,
            });
            const saved = await repo.save(entity);
            return res.status(201).json({ status: true, message: 'Acknowledgement created', data: saved });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
    // GET /acknowledgement → Fetch all acknowledgements by organisation_id only (no role filter)
    async list(req, res) {
        try {
            const organisationId = (0, organisationFilter_1.getScopeContext)(req)?.organisationId ?? (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({ status: false, message: 'organisation_id is required (query or X-Organisation-Id header)' });
            }
            const repo = data_source_1.AppDataSource.getRepository(Acknowledgement_entity_1.Acknowledgement);
            const list = await repo.createQueryBuilder('ack')
                .where('ack.organisation_id = :organisationId', { organisationId })
                .orderBy('ack.createdAt', 'DESC')
                .getMany();
            const data = list.map(item => ({
                id: item.id,
                message: item.message,
                fileName: item.fileName,
                fileUrl: item.fileUrl,
                filePath: item.filePath,
                dated: item.createdAt,
                createdAt: item.createdAt,
                updatedAt: item.updatedAt,
            }));
            return res.status(200).json({ status: true, message: 'OK', data });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
    // GET /acknowledgement/:id → Get single acknowledgement by id (scoped by organisation_id)
    async getOne(req, res) {
        try {
            const id = parseInt(req.params.id, 10);
            if (isNaN(id))
                return res.status(400).json({ status: false, message: 'Invalid id' });
            const organisationId = (0, organisationFilter_1.getScopeContext)(req)?.organisationId ?? (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({ status: false, message: 'organisation_id is required (query or X-Organisation-Id header)' });
            }
            const repo = data_source_1.AppDataSource.getRepository(Acknowledgement_entity_1.Acknowledgement);
            const item = await repo.createQueryBuilder('ack')
                .where('ack.id = :id', { id })
                .andWhere('ack.organisation_id = :organisationId', { organisationId })
                .getOne();
            if (!item) {
                return res.status(404).json({ status: false, message: 'Acknowledgement not found' });
            }
            return res.status(200).json({
                status: true,
                message: 'OK',
                data: {
                    id: item.id,
                    message: item.message,
                    fileName: item.fileName,
                    fileUrl: item.fileUrl,
                    filePath: item.filePath,
                    dated: item.createdAt,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt,
                },
            });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
    // PUT /acknowledgement/:id → Update an acknowledgement (by id + organisation_id)
    async update(req, res) {
        try {
            const id = parseInt(req.params.id, 10);
            if (isNaN(id))
                return res.status(400).json({ status: false, message: 'Invalid id' });
            const { message, fileUrl } = req.body;
            const organisationId = (0, organisationFilter_1.getScopeContext)(req)?.organisationId ?? (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({ status: false, message: 'organisation_id is required (query or X-Organisation-Id header)' });
            }
            const repo = data_source_1.AppDataSource.getRepository(Acknowledgement_entity_1.Acknowledgement);
            const existing = await repo.createQueryBuilder('ack')
                .where('ack.id = :id', { id })
                .andWhere('ack.organisation_id = :organisationId', { organisationId })
                .getOne();
            if (!existing) {
                return res.status(404).json({ status: false, message: 'Acknowledgement not found' });
            }
            let filePath = existing.filePath;
            let fileName = existing.fileName;
            if (req.file) {
                const uploadedFile = await (0, aws_1.uploadToS3)(req.file, "Acknowledgement");
                fileName = uploadedFile ? req.file?.originalname || null : null;
                filePath = uploadedFile ? uploadedFile.url : null;
            }
            // If neither existing file nor new file nor fileUrl provided, validation fails
            // if (!filePath && !fileUrl && !existing.fileUrl && !existing.filePath) {
            //     return res.status(400).json({ status: false, message: 'Either file or fileUrl must be present' });
            // }
            repo.merge(existing, {
                message: message ?? existing.message,
                fileName,
                filePath,
                fileUrl: (fileUrl !== undefined ? fileUrl : existing.fileUrl) || null,
            });
            const saved = await repo.save(existing);
            return res.status(200).json({ status: true, message: 'Acknowledgement updated', data: saved });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
    // DELETE /acknowledgement/:id → Delete a single acknowledgement (by id + organisation_id)
    async remove(req, res) {
        try {
            const id = parseInt(req.params.id, 10);
            if (isNaN(id))
                return res.status(400).json({ status: false, message: 'Invalid id' });
            const organisationId = (0, organisationFilter_1.getScopeContext)(req)?.organisationId ?? (req.query?.organisation_id != null ? Number(req.query.organisation_id) : NaN);
            if (organisationId == null || isNaN(organisationId)) {
                return res.status(400).json({ status: false, message: 'organisation_id is required (query or X-Organisation-Id header)' });
            }
            const repo = data_source_1.AppDataSource.getRepository(Acknowledgement_entity_1.Acknowledgement);
            const existing = await repo.createQueryBuilder('ack')
                .where('ack.id = :id', { id })
                .andWhere('ack.organisation_id = :organisationId', { organisationId })
                .getOne();
            if (!existing) {
                return res.status(404).json({ status: false, message: 'Acknowledgement not found' });
            }
            if (existing.filePath) {
                await (0, aws_1.deleteFromS3)(existing.filePath);
            }
            await repo.remove(existing);
            return res.status(200).json({ status: true, message: 'Acknowledgement deleted', data: { id } });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
    // DELETE /acknowledgement → Clear isShowMessage for learners in scope only (organisation + centre)
    async clearAll(req, res) {
        try {
            const repo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
            if (req.user) {
                const { applyLearnerScope, getScopeContext } = await Promise.resolve().then(() => __importStar(require('../util/organisationFilter')));
                const subQb = repo.createQueryBuilder('learner').select('learner.learner_id');
                await applyLearnerScope(subQb, req.user, 'learner', { scopeContext: getScopeContext(req) });
                const learners = await subQb.getMany();
                const ids = learners.map((l) => l.learner_id);
                if (ids.length === 0) {
                    return res.status(200).json({ status: true, message: 'No learners in scope', data: null });
                }
                await repo.createQueryBuilder().update(Learner_entity_1.Learner).set({ isShowMessage: true }).where('learner_id IN (:...ids)', { ids }).execute();
            }
            else {
                await repo.createQueryBuilder().update(Learner_entity_1.Learner).set({ isShowMessage: true }).execute();
            }
            return res.status(200).json({ status: true, message: 'Acknowledgements cleared for learners in scope', data: null });
        }
        catch (error) {
            return res.status(500).json({ status: false, message: 'Internal Server Error', data: { error: error.message } });
        }
    }
}
exports.AcknowledgementController = AcknowledgementController;
exports.default = AcknowledgementController;
//# sourceMappingURL=AcknowledgementController.js.map