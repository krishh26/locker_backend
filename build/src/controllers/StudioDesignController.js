"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const StudioDesign_entity_1 = require("../entity/StudioDesign.entity");
const StudioDesignVersion_entity_1 = require("../entity/StudioDesignVersion.entity");
const getAuthUserId_1 = require("../util/getAuthUserId");
const aws_1 = require("../util/aws");
const document_schema_1 = require("../studio/document-schema");
const StudioExport_entity_1 = require("../entity/StudioExport.entity");
const render_pdf_1 = require("../studio/render-pdf");
const aws_2 = require("../util/aws");
const VERSION_LIMIT = 30;
class StudioDesignController {
    constructor() {
        this.designs = () => data_source_1.AppDataSource.getRepository(StudioDesign_entity_1.StudioDesign);
        this.versionRepo = () => data_source_1.AppDataSource.getRepository(StudioDesignVersion_entity_1.StudioDesignVersion);
        this.create = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const name = typeof req.body?.name === "string" && req.body.name.trim()
                    ? req.body.name.trim().slice(0, 200)
                    : "Untitled newsletter";
                const blank = {
                    schemaVersion: 1,
                    id: `local-${Date.now()}`,
                    name,
                    pages: [
                        {
                            id: `page-${Date.now()}`,
                            name: "Page 1",
                            width: 794,
                            height: 1123,
                            background: "#ffffff",
                            elements: [],
                        },
                    ],
                };
                const checked = (0, document_schema_1.validateStudioDocument)(blank);
                if ((0, document_schema_1.isInvalid)(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors });
                }
                const saved = await this.designs().save(this.designs().create({
                    name,
                    owner_id: ownerId,
                    schema_version: 1,
                    document: checked.document,
                    revision: 1,
                }));
                await this.snapshot(saved);
                return res.status(201).json({ status: true, data: this.present(saved) });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not create document", error: String(error) });
            }
        };
        this.list = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const rows = await this.designs().find({
                    where: { owner_id: ownerId },
                    order: { updated_at: "DESC" },
                    take: 50,
                });
                return res.json({
                    status: true,
                    data: rows.map((row) => ({
                        id: row.id,
                        name: row.name,
                        revision: row.revision,
                        updated_at: row.updated_at,
                        created_at: row.created_at,
                    })),
                });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not list documents", error: String(error) });
            }
        };
        this.getOne = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const row = await this.owned(Number(req.params.id), ownerId);
                if (!row)
                    return res.status(404).json({ status: false, message: "Document not found" });
                return res.json({ status: true, data: this.present(row) });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not load document", error: String(error) });
            }
        };
        this.update = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const id = Number(req.params.id);
                const expected = Number(req.body?.revision);
                if (!Number.isInteger(expected)) {
                    return res.status(400).json({ status: false, message: "Revision is required" });
                }
                const checked = (0, document_schema_1.validateStudioDocument)(req.body?.document);
                if ((0, document_schema_1.isInvalid)(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors });
                }
                const name = typeof req.body?.name === "string" && req.body.name.trim()
                    ? req.body.name.trim().slice(0, 200)
                    : String(checked.document.name);
                const document = await this.storeInlineImages({ ...checked.document, name });
                const result = await this.designs()
                    .createQueryBuilder()
                    .update(StudioDesign_entity_1.StudioDesign)
                    .set({
                    name,
                    document,
                    schema_version: 1,
                    revision: () => `"revision" + 1`,
                })
                    .where("id = :id AND owner_id = :ownerId AND revision = :expected", {
                    id,
                    ownerId,
                    expected,
                })
                    .execute();
                if (!result.affected) {
                    const current = await this.owned(id, ownerId);
                    if (!current)
                        return res.status(404).json({ status: false, message: "Document not found" });
                    return res.status(409).json({
                        status: false,
                        message: "Document was updated elsewhere",
                        data: { revision: current.revision },
                    });
                }
                const saved = await this.owned(id, ownerId);
                if (saved)
                    await this.snapshot(saved);
                return res.json({ status: true, data: saved ? this.present(saved) : null });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not save document", error: String(error) });
            }
        };
        this.duplicate = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const source = await this.owned(Number(req.params.id), ownerId);
                if (!source)
                    return res.status(404).json({ status: false, message: "Document not found" });
                const name = `${source.name} copy`.slice(0, 200);
                const document = { ...source.document, name };
                const saved = await this.designs().save(this.designs().create({
                    name,
                    owner_id: ownerId,
                    schema_version: source.schema_version,
                    document,
                    revision: 1,
                }));
                await this.snapshot(saved);
                return res.status(201).json({ status: true, data: this.present(saved) });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not duplicate document", error: String(error) });
            }
        };
        this.listVersions = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const design = await this.owned(Number(req.params.id), ownerId);
                if (!design)
                    return res.status(404).json({ status: false, message: "Document not found" });
                const rows = await this.versionRepo().find({
                    where: { design_id: design.id },
                    order: { id: "DESC" },
                    take: VERSION_LIMIT,
                });
                return res.json({
                    status: true,
                    data: rows.map((row) => ({
                        id: row.id,
                        revision: row.revision,
                        name: row.name,
                        created_at: row.created_at,
                    })),
                });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not load history", error: String(error) });
            }
        };
        this.restore = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const id = Number(req.params.id);
                const expected = Number(req.body?.revision);
                const versionId = Number(req.body?.versionId);
                const design = await this.owned(id, ownerId);
                if (!design)
                    return res.status(404).json({ status: false, message: "Document not found" });
                if (!(0, document_schema_1.canApplyRevision)(design.revision, expected)) {
                    return res.status(409).json({
                        status: false,
                        message: "Document was updated elsewhere",
                        data: { revision: design.revision },
                    });
                }
                const version = await this.versionRepo().findOne({ where: { id: versionId, design_id: id } });
                if (!version)
                    return res.status(404).json({ status: false, message: "Version not found" });
                const checked = (0, document_schema_1.validateStudioDocument)(version.document);
                if ((0, document_schema_1.isInvalid)(checked)) {
                    return res.status(400).json({ status: false, message: "Stored version is invalid", errors: checked.errors });
                }
                const result = await this.designs()
                    .createQueryBuilder()
                    .update(StudioDesign_entity_1.StudioDesign)
                    .set({
                    name: version.name,
                    document: checked.document,
                    revision: () => `"revision" + 1`,
                })
                    .where("id = :id AND owner_id = :ownerId AND revision = :expected", { id, ownerId, expected })
                    .execute();
                if (!result.affected) {
                    return res.status(409).json({ status: false, message: "Document was updated elsewhere" });
                }
                const saved = await this.owned(id, ownerId);
                if (saved)
                    await this.snapshot(saved);
                return res.json({ status: true, data: saved ? this.present(saved) : null });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not restore version", error: String(error) });
            }
        };
        this.startExport = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const design = await this.owned(Number(req.params.id), ownerId);
                if (!design)
                    return res.status(404).json({ status: false, message: "Document not found" });
                const checked = (0, document_schema_1.validateStudioDocument)(design.document);
                if ((0, document_schema_1.isInvalid)(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors });
                }
                const pages = checked.document.pages.length;
                const saved = await data_source_1.AppDataSource.getRepository(StudioExport_entity_1.StudioExport).save({
                    design_id: design.id,
                    owner_id: ownerId,
                    status: StudioExport_entity_1.StudioExportStatus.Queued,
                    page_count: pages,
                    s3_key: null,
                    error: null,
                });
                res.status(202).json({
                    status: true,
                    data: { id: saved.id, status: saved.status, page_count: saved.page_count },
                });
                setImmediate(() => {
                    void this.runExport(saved.id, ownerId);
                });
            }
            catch (error) {
                return res.status(500).json({ status: false, message: "Could not start export" });
            }
        };
        this.exportStatus = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const row = await this.ownedExport(Number(req.params.exportId), Number(req.params.id), ownerId);
                if (!row)
                    return res.status(404).json({ status: false, message: "Export not found" });
                return res.json({
                    status: true,
                    data: {
                        id: row.id,
                        status: row.status,
                        page_count: row.page_count,
                        error: row.status === StudioExport_entity_1.StudioExportStatus.Failed ? "Export failed" : null,
                    },
                });
            }
            catch {
                return res.status(500).json({ status: false, message: "Could not read export status" });
            }
        };
        this.exportDownload = async (req, res) => {
            try {
                const ownerId = this.ownerId(req, res);
                if (ownerId == null)
                    return;
                const row = await this.ownedExport(Number(req.params.exportId), Number(req.params.id), ownerId);
                if (!row || row.status !== StudioExport_entity_1.StudioExportStatus.Ready || !row.s3_key) {
                    return res.status(404).json({ status: false, message: "Export is not ready" });
                }
                const url = await (0, aws_2.presignDownload)(row.s3_key, `newsletter-${row.design_id}.pdf`);
                return res.json({ status: true, data: { url } });
            }
            catch {
                return res.status(500).json({ status: false, message: "Could not create download link" });
            }
        };
        this.runExport = async (exportId, ownerId) => {
            const repo = data_source_1.AppDataSource.getRepository(StudioExport_entity_1.StudioExport);
            const row = await repo.findOne({ where: { id: exportId, owner_id: ownerId } });
            if (!row)
                return;
            row.status = StudioExport_entity_1.StudioExportStatus.Running;
            await repo.save(row);
            try {
                const design = await this.owned(row.design_id, ownerId);
                if (!design)
                    throw new Error("missing");
                const pdf = await (0, render_pdf_1.renderStudioPdf)(design.document);
                const key = `LockerStudio/exports/${ownerId}/${row.design_id}/${row.id}.pdf`;
                await (0, aws_2.uploadPrivateObject)(pdf, key, "application/pdf");
                row.status = StudioExport_entity_1.StudioExportStatus.Ready;
                row.s3_key = key;
                row.error = null;
                await repo.save(row);
            }
            catch (error) {
                row.status = StudioExport_entity_1.StudioExportStatus.Failed;
                row.error = "Export failed";
                await repo.save(row);
                console.error("Studio PDF export failed", error);
            }
        };
    }
    ownerId(req, res) {
        const id = (0, getAuthUserId_1.getAuthUserId)(req.user);
        if (id == null) {
            res.status(401).json({ status: false, message: "Unauthorized" });
            return null;
        }
        return id;
    }
    async owned(id, ownerId) {
        return this.designs().findOne({ where: { id, owner_id: ownerId } });
    }
    async snapshot(design) {
        await this.versionRepo().save(this.versionRepo().create({
            design_id: design.id,
            revision: design.revision,
            name: design.name,
            document: design.document,
        }));
        const rows = await this.versionRepo().find({
            where: { design_id: design.id },
            order: { id: "DESC" },
        });
        const extra = rows.slice(VERSION_LIMIT);
        if (extra.length) {
            await this.versionRepo().delete(extra.map((row) => row.id));
        }
    }
    async storeInlineImages(document) {
        const pages = document.pages;
        for (const page of pages) {
            const elements = page.elements;
            for (const element of elements) {
                if (element.type !== "image" || typeof element.src !== "string")
                    continue;
                if (!element.src.startsWith("data:image/"))
                    continue;
                const match = element.src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
                if (!match)
                    continue;
                const buffer = Buffer.from(match[2], "base64");
                const extension = match[1].split("/")[1] || "png";
                const uploaded = await (0, aws_1.uploadToS3)({ buffer, originalname: `studio.${extension}` }, "LockerStudio");
                element.src = uploaded.url;
            }
        }
        return document;
    }
    ownedExport(exportId, designId, ownerId) {
        return data_source_1.AppDataSource.getRepository(StudioExport_entity_1.StudioExport).findOne({
            where: { id: exportId, design_id: designId, owner_id: ownerId },
        });
    }
    present(row) {
        return {
            id: row.id,
            name: row.name,
            revision: row.revision,
            schema_version: row.schema_version,
            document: row.document,
            updated_at: row.updated_at,
            created_at: row.created_at,
        };
    }
}
exports.default = StudioDesignController;
//# sourceMappingURL=StudioDesignController.js.map