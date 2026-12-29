import { Response } from "express"
import { AppDataSource } from "../data-source"
import { StudioDesign } from "../entity/StudioDesign.entity"
import { StudioDesignVersion } from "../entity/StudioDesignVersion.entity"
import { CustomRequest } from "../util/Interface/expressInterface"
import { getAuthUserId } from "../util/getAuthUserId"
import { uploadToS3 } from "../util/aws"
import { canApplyRevision, isInvalid, validateStudioDocument } from "../studio/document-schema"
import { canvaImportCapability, parseCanvaUrl } from "../studio/canva-url"
import { listGoogleFonts } from "../studio/google-fonts"
import { StudioExport, StudioExportStatus } from "../entity/StudioExport.entity"
import { renderStudioPdf } from "../studio/render-pdf"
import { presignDownload, uploadPrivateObject } from "../util/aws"

const VERSION_LIMIT = 30

class StudioDesignController {
    private designs = () => AppDataSource.getRepository(StudioDesign)
    private versionRepo = () => AppDataSource.getRepository(StudioDesignVersion)

    private ownerId(req: CustomRequest, res: Response): number | null {
        const id = getAuthUserId(req.user)
        if (id == null) {
            res.status(401).json({ status: false, message: "Unauthorized" })
            return null
        }
        return id
    }

    private async owned(id: number, ownerId: number) {
        return this.designs().findOne({ where: { id, owner_id: ownerId } })
    }

    private async snapshot(design: StudioDesign) {
        await this.versionRepo().save(
            this.versionRepo().create({
                design_id: design.id,
                revision: design.revision,
                name: design.name,
                document: design.document,
            }),
        )
        const rows = await this.versionRepo().find({
            where: { design_id: design.id },
            order: { id: "DESC" },
        })
        const extra = rows.slice(VERSION_LIMIT)
        if (extra.length) {
            await this.versionRepo().delete(extra.map((row) => row.id))
        }
    }

    private async storeInlineImages(document: Record<string, unknown>) {
        const pages = document.pages as Array<Record<string, unknown>>
        for (const page of pages) {
            const elements = page.elements as Array<Record<string, unknown>>
            if (typeof page.backgroundImage === "string" && page.backgroundImage.startsWith("data:image/")) {
                const match = page.backgroundImage.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
                if (match) {
                    const uploaded = await uploadToS3(
                        { buffer: Buffer.from(match[2], "base64"), originalname: `studio.${match[1].split("/")[1] || "png"}` },
                        "LockerStudio",
                    )
                    page.backgroundImage = uploaded.url
                }
            }
            for (const element of elements) {
                if (element.type !== "image" || typeof element.src !== "string") continue
                if (!element.src.startsWith("data:image/")) continue
                const match = element.src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
                if (!match) continue
                const buffer = Buffer.from(match[2], "base64")
                const extension = match[1].split("/")[1] || "png"
                const uploaded = await uploadToS3(
                    { buffer, originalname: `studio.${extension}` },
                    "LockerStudio",
                )
                element.src = uploaded.url
            }
        }
        return document
    }

    public listFonts = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        const q = typeof req.query.q === "string" ? req.query.q.slice(0, 80) : ""
        const category = typeof req.query.category === "string" ? req.query.category.slice(0, 40) : ""
        const subset = typeof req.query.subset === "string" ? req.query.subset.slice(0, 40) : ""
        const data = await listGoogleFonts({ q, category, subset })
        return res.json({ status: true, data })
    }

    public canvaCapability = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        return res.json({ status: true, data: canvaImportCapability() })
    }

    public canvaInspect = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        const parsed = parseCanvaUrl(req.body?.url)
        if (parsed.ok === false) {
            return res.status(400).json({ status: false, message: parsed.message })
        }
        const capability = canvaImportCapability()
        return res.json({
            status: true,
            data: {
                url: parsed.href,
                kind: parsed.kind,
                designId: parsed.designId,
                shortlinkId: parsed.shortlinkId,
                directAccess: false,
                publicUrlGrantsAccess: false,
                capability,
                nextStep: "export-pptx",
                message:
                    "A public Canva URL does not grant access to the editable design. Export the design as PPTX from Canva, then upload that file. This link is kept so you do not need to start over.",
            },
        })
    }

    public create = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const name = typeof req.body?.name === "string" && req.body.name.trim()
                ? req.body.name.trim().slice(0, 200)
                : "Untitled newsletter"

            let document: Record<string, unknown>
            if (req.body?.document !== undefined) {
                const checked = validateStudioDocument(req.body.document)
                if (isInvalid(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
                }
                document = await this.storeInlineImages({ ...checked.document, name })
            } else {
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
                }
                const checked = validateStudioDocument(blank)
                if (isInvalid(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
                }
                document = checked.document
            }

            const saved = await this.designs().save(
                this.designs().create({
                    name,
                    owner_id: ownerId,
                    schema_version: 1,
                    document,
                    revision: 1,
                }),
            )
            await this.snapshot(saved)
            return res.status(201).json({ status: true, data: this.present(saved) })
        } catch (error) {
            console.error("Could not create studio document", error)
            return res.status(500).json({ status: false, message: "Could not create document" })
        }
    }

    public list = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const rows = await this.designs().find({
                where: { owner_id: ownerId },
                order: { updated_at: "DESC" },
                take: 50,
            })
            return res.json({
                status: true,
                data: rows.map((row) => ({
                    id: row.id,
                    name: row.name,
                    revision: row.revision,
                    updated_at: row.updated_at,
                    created_at: row.created_at,
                })),
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not list documents" })
        }
    }

    public getOne = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const row = await this.owned(Number(req.params.id), ownerId)
            if (!row) return res.status(404).json({ status: false, message: "Document not found" })
            return res.json({ status: true, data: this.present(row) })
        } catch {
            return res.status(500).json({ status: false, message: "Could not load document" })
        }
    }

    public update = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const id = Number(req.params.id)
            const expected = Number(req.body?.revision)
            if (!Number.isInteger(expected)) {
                return res.status(400).json({ status: false, message: "Revision is required" })
            }
            const checked = validateStudioDocument(req.body?.document)
            if (isInvalid(checked)) {
                return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
            }
            const name = typeof req.body?.name === "string" && req.body.name.trim()
                ? req.body.name.trim().slice(0, 200)
                : String(checked.document.name)
            const document = await this.storeInlineImages({ ...checked.document, name })
            const result = await this.designs()
                .createQueryBuilder()
                .update(StudioDesign)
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
                .execute()
            if (!result.affected) {
                const current = await this.owned(id, ownerId)
                if (!current) return res.status(404).json({ status: false, message: "Document not found" })
                return res.status(409).json({
                    status: false,
                    message: "Document was updated elsewhere",
                    data: { revision: current.revision },
                })
            }
            const saved = await this.owned(id, ownerId)
            if (saved) await this.snapshot(saved)
            return res.json({ status: true, data: saved ? this.present(saved) : null })
        } catch {
            return res.status(500).json({ status: false, message: "Could not save document" })
        }
    }

    public duplicate = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const source = await this.owned(Number(req.params.id), ownerId)
            if (!source) return res.status(404).json({ status: false, message: "Document not found" })
            const name = `${source.name} copy`.slice(0, 200)
            const document = { ...(source.document as Record<string, unknown>), name }
            const saved = await this.designs().save(
                this.designs().create({
                    name,
                    owner_id: ownerId,
                    schema_version: source.schema_version,
                    document,
                    revision: 1,
                }),
            )
            await this.snapshot(saved)
            return res.status(201).json({ status: true, data: this.present(saved) })
        } catch {
            return res.status(500).json({ status: false, message: "Could not duplicate document" })
        }
    }

    public listVersions = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const design = await this.owned(Number(req.params.id), ownerId)
            if (!design) return res.status(404).json({ status: false, message: "Document not found" })
            const rows = await this.versionRepo().find({
                where: { design_id: design.id },
                order: { id: "DESC" },
                take: VERSION_LIMIT,
            })
            return res.json({
                status: true,
                data: rows.map((row) => ({
                    id: row.id,
                    revision: row.revision,
                    name: row.name,
                    created_at: row.created_at,
                })),
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not load history" })
        }
    }

    public restore = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const id = Number(req.params.id)
            const expected = Number(req.body?.revision)
            const versionId = Number(req.body?.versionId)
            const design = await this.owned(id, ownerId)
            if (!design) return res.status(404).json({ status: false, message: "Document not found" })
            if (!canApplyRevision(design.revision, expected)) {
                return res.status(409).json({
                    status: false,
                    message: "Document was updated elsewhere",
                    data: { revision: design.revision },
                })
            }
            const version = await this.versionRepo().findOne({ where: { id: versionId, design_id: id } })
            if (!version) return res.status(404).json({ status: false, message: "Version not found" })
            const checked = validateStudioDocument(version.document)
            if (isInvalid(checked)) {
                return res.status(400).json({ status: false, message: "Stored version is invalid", errors: checked.errors })
            }
            const result = await this.designs()
                .createQueryBuilder()
                .update(StudioDesign)
                .set({
                    name: version.name,
                    document: checked.document,
                    revision: () => `"revision" + 1`,
                })
                .where("id = :id AND owner_id = :ownerId AND revision = :expected", { id, ownerId, expected })
                .execute()
            if (!result.affected) {
                return res.status(409).json({ status: false, message: "Document was updated elsewhere" })
            }
            const saved = await this.owned(id, ownerId)
            if (saved) await this.snapshot(saved)
            return res.json({ status: true, data: saved ? this.present(saved) : null })
        } catch {
            return res.status(500).json({ status: false, message: "Could not restore version" })
        }
    }

    public startExport = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const design = await this.owned(Number(req.params.id), ownerId)
            if (!design) return res.status(404).json({ status: false, message: "Document not found" })
            const checked = validateStudioDocument(design.document)
            if (isInvalid(checked)) {
                return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
            }
            const pages = (checked.document.pages as unknown[]).length
            const saved = await AppDataSource.getRepository(StudioExport).save({
                design_id: design.id,
                owner_id: ownerId,
                status: StudioExportStatus.Queued,
                page_count: pages,
                s3_key: null,
                error: null,
            })
            res.status(202).json({
                status: true,
                data: { id: saved.id, status: saved.status, page_count: saved.page_count },
            })
            setImmediate(() => {
                void this.runExport(saved.id, ownerId)
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not start export" })
        }
    }

    public exportStatus = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const row = await this.ownedExport(Number(req.params.exportId), Number(req.params.id), ownerId)
            if (!row) return res.status(404).json({ status: false, message: "Export not found" })
            return res.json({
                status: true,
                data: {
                    id: row.id,
                    status: row.status,
                    page_count: row.page_count,
                    error: row.status === StudioExportStatus.Failed ? "Export failed" : null,
                },
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not read export status" })
        }
    }

    public exportDownload = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const row = await this.ownedExport(Number(req.params.exportId), Number(req.params.id), ownerId)
            if (!row || row.status !== StudioExportStatus.Ready || !row.s3_key) {
                return res.status(404).json({ status: false, message: "Export is not ready" })
            }
            const url = await presignDownload(row.s3_key, `newsletter-${row.design_id}.pdf`)
            return res.json({ status: true, data: { url } })
        } catch {
            return res.status(500).json({ status: false, message: "Could not create download link" })
        }
    }

    private ownedExport(exportId: number, designId: number, ownerId: number) {
        return AppDataSource.getRepository(StudioExport).findOne({
            where: { id: exportId, design_id: designId, owner_id: ownerId },
        })
    }

    private runExport = async (exportId: number, ownerId: number) => {
        const repo = AppDataSource.getRepository(StudioExport)
        const row = await repo.findOne({ where: { id: exportId, owner_id: ownerId } })
        if (!row) return
        row.status = StudioExportStatus.Running
        await repo.save(row)
        try {
            const design = await this.owned(row.design_id, ownerId)
            if (!design) throw new Error("missing")
            const pdf = await renderStudioPdf(design.document as Record<string, unknown>)
            const key = `LockerStudio/exports/${ownerId}/${row.design_id}/${row.id}.pdf`
            await uploadPrivateObject(pdf, key, "application/pdf")
            row.status = StudioExportStatus.Ready
            row.s3_key = key
            row.error = null
            await repo.save(row)
        } catch (exportError) {
            row.status = StudioExportStatus.Failed
            row.error = "Export failed"
            await repo.save(row)
            console.error("Studio PDF export failed", exportError)
        }
    }

    private present(row: StudioDesign) {
        return {
            id: row.id,
            name: row.name,
            revision: row.revision,
            schema_version: row.schema_version,
            document: row.document,
            updated_at: row.updated_at,
            created_at: row.created_at,
        }
    }
}

export default StudioDesignController
