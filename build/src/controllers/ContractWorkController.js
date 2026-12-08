"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const Contractwork_entity_1 = require("../entity/Contractwork.entity");
const Learner_entity_1 = require("../entity/Learner.entity");
const organisationFilter_1 = require("../util/organisationFilter");
class ContractWorkController {
    async createContractWork(req, res) {
        try {
            const contractworkRepository = data_source_1.AppDataSource.getRepository(Contractwork_entity_1.ContractWork);
            const learnerId = req.body?.learner_id;
            if (learnerId != null && req.user) {
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id = :learnerId', { learnerId });
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if (!(await learnerQb.getOne())) {
                    return res.status(403).json({ message: "You do not have access to this learner", status: false });
                }
            }
            const contractwork = await contractworkRepository.create(req.body);
            const savedContractwork = await contractworkRepository.save(contractwork);
            return res.status(200).json({
                message: "Contract work created successfully",
                status: true,
                data: savedContractwork
            });
        }
        catch (error) {
            console.log(error);
            return res.status(500).json({
                message: "Internal Server Error",
                status: false,
                error: error.message
            });
        }
    }
    async updateContractWork(req, res) {
        try {
            const contractworkRepository = data_source_1.AppDataSource.getRepository(Contractwork_entity_1.ContractWork);
            const id = parseInt(req.params.id);
            let contractwork = await contractworkRepository.findOne({ where: { id }, relations: ['learner_id'] });
            if (!contractwork) {
                return res.status(404).json({
                    message: "Contract work not found",
                    status: false
                });
            }
            if (req.user && contractwork.learner_id) {
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const lid = contractwork.learner_id.learner_id ?? contractwork.learner_id;
                const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id = :learnerId', { learnerId: lid });
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if (!(await learnerQb.getOne())) {
                    return res.status(403).json({ message: "You do not have access to this contract work", status: false });
                }
            }
            contractworkRepository.merge(contractwork, req.body);
            contractwork = await contractworkRepository.save(contractwork);
            return res.status(200).json({
                message: "Contract work updated successfully",
                status: true,
                data: contractwork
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
    async deleteContractWork(req, res) {
        try {
            const id = parseInt(req.params.id);
            const contractworkRepository = data_source_1.AppDataSource.getRepository(Contractwork_entity_1.ContractWork);
            const contractwork = await contractworkRepository.findOne({ where: { id }, relations: ['learner_id'] });
            if (!contractwork) {
                return res.status(404).json({
                    message: 'Contract work not found',
                    status: false,
                });
            }
            if (req.user && contractwork.learner_id) {
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const lid = contractwork.learner_id.learner_id ?? contractwork.learner_id;
                const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id = :learnerId', { learnerId: lid });
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if (!(await learnerQb.getOne())) {
                    return res.status(403).json({ message: "You do not have access to this contract work", status: false });
                }
            }
            await contractworkRepository.remove(contractwork);
            return res.status(200).json({
                message: 'Contract work deleted successfully',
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
    async getContractWorks(req, res) {
        try {
            const contractworkRepository = data_source_1.AppDataSource.getRepository(Contractwork_entity_1.ContractWork);
            const { learner_id } = req.query;
            if (!learner_id) {
                return res.status(400).json({ message: "learner_id is required", status: false });
            }
            const qb = contractworkRepository.createQueryBuilder('contractwork')
                .leftJoinAndSelect('contractwork.last_editer', 'last_editer')
                .leftJoin('contractwork.learner_id', 'learner')
                .andWhere('contractwork.learner_id = :learner_id', { learner_id });
            if (req.user) {
                await (0, organisationFilter_1.applyLearnerScope)(qb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
            }
            const [contractwork, count] = await qb
                .orderBy('contractwork.created_at', 'ASC')
                .getManyAndCount();
            if (req.user && contractwork.length === 0) {
                const learnerRepo = data_source_1.AppDataSource.getRepository(Learner_entity_1.Learner);
                const learnerQb = learnerRepo.createQueryBuilder('learner').where('learner.learner_id = :learnerId', { learnerId: Number(learner_id) });
                await (0, organisationFilter_1.applyLearnerScope)(learnerQb, req.user, 'learner', { scopeContext: (0, organisationFilter_1.getScopeContext)(req) });
                if (!(await learnerQb.getOne())) {
                    return res.status(403).json({ message: "You do not have access to this learner's contract works", status: false });
                }
            }
            return res.status(200).json({
                message: "Contract work fetched successfully",
                status: true,
                data: contractwork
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
exports.default = ContractWorkController;
//# sourceMappingURL=ContractWorkController.js.map