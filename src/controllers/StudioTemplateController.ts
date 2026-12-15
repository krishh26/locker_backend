import { Response } from "express"
import { AppDataSource } from "../data-source"
import { StudioDesign } from "../entity/StudioDesign.entity"
import { StudioDesignVersion } from "../entity/StudioDesignVersion.entity"
import { StudioTemplate, StudioTemplateStatus } from "../entity/StudioTemplate.entity"
import { CustomRequest } from "../util/Interface/expressInterface"
import { getAuthUserId } from "../util/getAuthUserId"
import { uploadToS3 } from "../util/aws"
import { isInvalid, validateStudioDocument } from "../studio/document-schema"
import { remintStudioDocument } from "../studio/clone-document"

const STATUSES = new Set<string>(Object.values(StudioTemplateStatus))

class StudioTemplateController {
    private templates = () => AppDataSource.getRepository(StudioTemplate)
    private designs = () => AppDataSource.getRepository(StudioDesign)
    private versions = () => AppDataSource.getRepository(StudioDesignVersion)

    private ownerId(req: CustomRequest, res: Response): number | null {
        const id = getAuthUserId(req.user)
        if (id == null) {
            res.status(401).json({ status: false, message: "Unauthorized" })
            return null
        }
        return id
    }

    private parseTags(input: unknown): string[] {
        if (!Array.isArray(input)) return []
        return input
            .filter((tag): tag is string => typeof tag === "string")
            .map((tag) => tag.trim().slice(0, 40))
            .filter(Boolean)
            .slice(0, 20)
    }

    private parseStatus(input: unknown, fallback: StudioTemplateStatus): StudioTemplateStatus {
        if (typeof input === "string" && STATUSES.has(input)) {
            return input as StudioTemplateStatus
        }
        return fallback
    }

    private dimensionsFromDocument(document: Record<string, unknown>) {
        const pages = document.pages as Array<Record<string, unknown>>
        const first = pages[0]
        const width = typeof first?.width === "number" ? first.width : 794
        const height = typeof first?.height === "number" ? first.height : 1123
        return { width, height }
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
                        "LockerStudio/templates",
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
                    "LockerStudio/templates",
                )
                element.src = uploaded.url
            }
        }
        return document
    }

    private async uploadDataUrl(dataUrl: unknown, folder: string): Promise<string | null> {
        if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) return null
        const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
        if (!match) return null
        if (match[2].length > 8_000_000) return null
        const extension = match[1].split("/")[1] || "png"
        const uploaded = await uploadToS3(
            { buffer: Buffer.from(match[2], "base64"), originalname: `thumb.${extension}` },
            folder,
        )
        return uploaded.url
    }

    private present(row: StudioTemplate, includeDocument = false) {
        return {
            id: row.id,
            name: row.name,
            description: row.description,
            category: row.category,
            tags: row.tags ?? [],
            thumbnail_url: row.thumbnail_url,
            cover_url: row.cover_url,
            width: row.width,
            height: row.height,
            schema_version: row.schema_version,
            status: row.status,
            revision: row.revision,
            creator_id: row.creator_id,
            created_at: row.created_at,
            updated_at: row.updated_at,
            ...(includeDocument ? { document: row.document } : {}),
        }
    }

    public list = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return

            const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : ""
            const category = typeof req.query.category === "string" ? req.query.category.trim() : ""
            const manage = req.query.manage === "1" || req.query.manage === "true"
            const statusFilter = typeof req.query.status === "string" ? req.query.status.trim() : ""

            const qb = this.templates().createQueryBuilder("t").orderBy("t.updated_at", "DESC").take(100)

            if (manage) {
                if (statusFilter && STATUSES.has(statusFilter)) {
                    qb.andWhere("t.status = :status", { status: statusFilter })
                }
            } else {
                qb.andWhere("t.status = :published", { published: StudioTemplateStatus.Published })
            }

            if (category) {
                qb.andWhere("t.category = :category", { category })
            }
            if (q) {
                qb.andWhere(
                    "(LOWER(t.name) LIKE :q OR LOWER(COALESCE(t.description, '')) LIKE :q OR LOWER(t.category) LIKE :q)",
                    { q: `%${q}%` },
                )
            }

            const rows = await qb.getMany()
            return res.json({
                status: true,
                data: rows.map((row) => this.present(row, false)),
            })
        } catch (error) {
            console.error("Could not list studio templates", error)
            return res.status(500).json({ status: false, message: "Could not list templates" })
        }
    }

    public getOne = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const row = await this.templates().findOne({ where: { id: Number(req.params.id) } })
            if (!row) return res.status(404).json({ status: false, message: "Template not found" })
            const manage = req.query.manage === "1" || req.query.manage === "true"
            if (!manage && row.status !== StudioTemplateStatus.Published) {
                return res.status(404).json({ status: false, message: "Template not found" })
            }
            return res.json({ status: true, data: this.present(row, true) })
        } catch {
            return res.status(500).json({ status: false, message: "Could not load template" })
        }
    }

    public create = async (req: CustomRequest, res: Response) => {
        try {
            const creatorId = this.ownerId(req, res)
            if (creatorId == null) return

            const name = typeof req.body?.name === "string" && req.body.name.trim()
                ? req.body.name.trim().slice(0, 200)
                : ""
            if (!name) {
                return res.status(400).json({ status: false, message: "Template name is required" })
            }

            const checked = validateStudioDocument(req.body?.document)
            if (isInvalid(checked)) {
                return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
            }

            const document = await this.storeInlineImages({ ...checked.document, name })
            const dims = this.dimensionsFromDocument(document)
            const width = Number.isFinite(Number(req.body?.width)) ? Number(req.body.width) : dims.width
            const height = Number.isFinite(Number(req.body?.height)) ? Number(req.body.height) : dims.height

            const status = this.parseStatus(req.body?.status, StudioTemplateStatus.Draft)
            // Never create as published if document validation somehow slipped; only explicit publish
            const finalStatus = status === StudioTemplateStatus.Published
                ? StudioTemplateStatus.Published
                : status === StudioTemplateStatus.Archived
                    ? StudioTemplateStatus.Archived
                    : StudioTemplateStatus.Draft

            let thumbnail = typeof req.body?.thumbnail_url === "string" ? req.body.thumbnail_url.slice(0, 1000) : null
            const uploadedThumb = await this.uploadDataUrl(req.body?.thumbnail_data_url, "LockerStudio/templates/thumbs")
            if (uploadedThumb) thumbnail = uploadedThumb

            let cover = typeof req.body?.cover_url === "string" ? req.body.cover_url.slice(0, 1000) : null
            const uploadedCover = await this.uploadDataUrl(req.body?.cover_data_url, "LockerStudio/templates/covers")
            if (uploadedCover) cover = uploadedCover

            const saved = await this.templates().save(
                this.templates().create({
                    name,
                    description: typeof req.body?.description === "string"
                        ? req.body.description.trim().slice(0, 2000) || null
                        : null,
                    category: typeof req.body?.category === "string" && req.body.category.trim()
                        ? req.body.category.trim().slice(0, 100)
                        : "General",
                    tags: this.parseTags(req.body?.tags),
                    thumbnail_url: thumbnail,
                    cover_url: cover,
                    width,
                    height,
                    schema_version: 1,
                    document,
                    status: finalStatus,
                    revision: 1,
                    creator_id: creatorId,
                }),
            )

            return res.status(201).json({ status: true, data: this.present(saved, true) })
        } catch (error) {
            console.error("Could not create studio template", error)
            return res.status(500).json({ status: false, message: "Could not create template" })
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

            const current = await this.templates().findOne({ where: { id } })
            if (!current) return res.status(404).json({ status: false, message: "Template not found" })
            if (current.revision !== expected) {
                return res.status(409).json({
                    status: false,
                    message: "Template was updated elsewhere",
                    data: { revision: current.revision },
                })
            }

            const patch: Partial<StudioTemplate> = {
                revision: current.revision + 1,
            }

            if (typeof req.body?.name === "string" && req.body.name.trim()) {
                patch.name = req.body.name.trim().slice(0, 200)
            }
            if (typeof req.body?.description === "string") {
                patch.description = req.body.description.trim().slice(0, 2000) || null
            }
            if (typeof req.body?.category === "string" && req.body.category.trim()) {
                patch.category = req.body.category.trim().slice(0, 100)
            }
            if (req.body?.tags !== undefined) {
                patch.tags = this.parseTags(req.body.tags)
            }
            if (req.body?.status !== undefined) {
                patch.status = this.parseStatus(req.body.status, current.status)
            }
            if (Number.isFinite(Number(req.body?.width))) patch.width = Number(req.body.width)
            if (Number.isFinite(Number(req.body?.height))) patch.height = Number(req.body.height)

            // Metadata-only updates must not corrupt document data
            if (req.body?.document !== undefined) {
                const checked = validateStudioDocument(req.body.document)
                if (isInvalid(checked)) {
                    return res.status(400).json({ status: false, message: "Invalid document", errors: checked.errors })
                }
                const document = await this.storeInlineImages({
                    ...checked.document,
                    name: patch.name ?? current.name,
                })
                patch.document = document
                const dims = this.dimensionsFromDocument(document)
                if (patch.width == null) patch.width = dims.width
                if (patch.height == null) patch.height = dims.height
            }

            if (typeof req.body?.thumbnail_url === "string") {
                patch.thumbnail_url = req.body.thumbnail_url.slice(0, 1000) || null
            }
            const uploadedThumb = await this.uploadDataUrl(req.body?.thumbnail_data_url, "LockerStudio/templates/thumbs")
            if (uploadedThumb) patch.thumbnail_url = uploadedThumb

            if (typeof req.body?.cover_url === "string") {
                patch.cover_url = req.body.cover_url.slice(0, 1000) || null
            }
            const uploadedCover = await this.uploadDataUrl(req.body?.cover_data_url, "LockerStudio/templates/covers")
            if (uploadedCover) patch.cover_url = uploadedCover

            const result = await this.templates()
                .createQueryBuilder()
                .update(StudioTemplate)
                .set(patch)
                .where("id = :id AND revision = :expected", { id, expected })
                .execute()

            if (!result.affected) {
                const again = await this.templates().findOne({ where: { id } })
                return res.status(409).json({
                    status: false,
                    message: "Template was updated elsewhere",
                    data: { revision: again?.revision ?? expected },
                })
            }

            const saved = await this.templates().findOne({ where: { id } })
            return res.json({ status: true, data: saved ? this.present(saved, true) : null })
        } catch (error) {
            console.error("Could not update studio template", error)
            return res.status(500).json({ status: false, message: "Could not update template" })
        }
    }

    public remove = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const id = Number(req.params.id)
            if (!Number.isInteger(id) || id < 1) {
                return res.status(400).json({ status: false, message: "Invalid template id" })
            }
            const existing = await this.templates().findOne({ where: { id } })
            if (!existing) {
                return res.status(404).json({ status: false, message: "Template not found" })
            }
            await this.templates().delete({ id })
            return res.json({ status: true, data: { id } })
        } catch (error) {
            console.error("Could not delete studio template", error)
            return res.status(500).json({ status: false, message: "Could not delete template" })
        }
    }

    public duplicate = async (req: CustomRequest, res: Response) => {
        try {
            const creatorId = this.ownerId(req, res)
            if (creatorId == null) return
            const source = await this.templates().findOne({ where: { id: Number(req.params.id) } })
            if (!source) return res.status(404).json({ status: false, message: "Template not found" })

            const name = `${source.name} copy`.slice(0, 200)
            const document = remintStudioDocument(source.document as Record<string, unknown>, name)
            const saved = await this.templates().save(
                this.templates().create({
                    name,
                    description: source.description,
                    category: source.category,
                    tags: [...(source.tags ?? [])],
                    thumbnail_url: source.thumbnail_url,
                    cover_url: source.cover_url,
                    width: source.width,
                    height: source.height,
                    schema_version: source.schema_version,
                    document,
                    status: StudioTemplateStatus.Draft,
                    revision: 1,
                    creator_id: creatorId,
                }),
            )
            return res.status(201).json({ status: true, data: this.present(saved, true) })
        } catch {
            return res.status(500).json({ status: false, message: "Could not duplicate template" })
        }
    }

    public use = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const source = await this.templates().findOne({ where: { id: Number(req.params.id) } })
            if (!source || source.status !== StudioTemplateStatus.Published) {
                return res.status(404).json({ status: false, message: "Template not found" })
            }

            const checked = validateStudioDocument(source.document)
            if (isInvalid(checked)) {
                return res.status(400).json({ status: false, message: "Stored template is invalid", errors: checked.errors })
            }

            const name = typeof req.body?.name === "string" && req.body.name.trim()
                ? req.body.name.trim().slice(0, 200)
                : source.name
            const document = remintStudioDocument(checked.document, name)

            const saved = await this.designs().save(
                this.designs().create({
                    name,
                    owner_id: ownerId,
                    schema_version: source.schema_version,
                    document,
                    revision: 1,
                }),
            )
            await this.versions().save(
                this.versions().create({
                    design_id: saved.id,
                    revision: saved.revision,
                    name: saved.name,
                    document: saved.document,
                }),
            )

            return res.status(201).json({
                status: true,
                data: {
                    id: saved.id,
                    name: saved.name,
                    revision: saved.revision,
                    schema_version: saved.schema_version,
                    document: saved.document,
                    updated_at: saved.updated_at,
                    created_at: saved.created_at,
                    template_id: source.id,
                },
            })
        } catch (error) {
            console.error("Could not create design from template", error)
            return res.status(500).json({ status: false, message: "Could not use template" })
        }
    }

    public categories = async (req: CustomRequest, res: Response) => {
        try {
            const ownerId = this.ownerId(req, res)
            if (ownerId == null) return
            const manage = req.query.manage === "1" || req.query.manage === "true"
            const qb = this.templates()
                .createQueryBuilder("t")
                .select("DISTINCT t.category", "category")
                .orderBy("t.category", "ASC")
            if (!manage) {
                qb.where("t.status = :published", { published: StudioTemplateStatus.Published })
            }
            const rows = await qb.getRawMany<{ category: string }>()
            return res.json({
                status: true,
                data: rows.map((row) => row.category).filter(Boolean),
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not load categories" })
        }
    }
}

export default StudioTemplateController
