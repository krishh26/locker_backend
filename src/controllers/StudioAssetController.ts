import { Response } from "express"
import { ILike, MoreThan } from "typeorm"
import { AppDataSource } from "../data-source"
import { StudioAsset } from "../entity/StudioAsset.entity"
import { StudioDesign } from "../entity/StudioDesign.entity"
import { StudioDesignVersion } from "../entity/StudioDesignVersion.entity"
import { StudioTemplate } from "../entity/StudioTemplate.entity"
import { CustomRequest } from "../util/Interface/expressInterface"
import { getAuthUserId } from "../util/getAuthUserId"
import { deleteFromS3, uploadToS3 } from "../util/aws"
import { documentUsesAsset } from "../studio/asset-usage"

const MAX_BYTES = 8_000_000
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"])

class StudioAssetController {
    private assets = () => AppDataSource.getRepository(StudioAsset)
    private designs = () => AppDataSource.getRepository(StudioDesign)
    private versions = () => AppDataSource.getRepository(StudioDesignVersion)
    private templates = () => AppDataSource.getRepository(StudioTemplate)

    private ownerId(req: CustomRequest, res: Response): number | null {
        const id = getAuthUserId(req.user)
        if (id == null) {
            res.status(401).json({ status: false, message: "Unauthorized" })
            return null
        }
        return id
    }

    private present(row: StudioAsset) {
        return {
            id: row.id,
            filename: row.filename,
            url: row.url,
            key: row.storage_key,
            mime_type: row.mime_type,
            file_size: row.file_size,
            created_at: row.created_at,
        }
    }

    public list = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        try {
            const page = Math.max(1, Number(req.query.page) || 1)
            const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24))
            const q = typeof req.query.q === "string" ? req.query.q.trim() : ""
            const recent = req.query.recent === "1"
            const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
            const where = {
                owner_id: ownerId,
                ...(q ? { filename: ILike(`%${q}%`) } : {}),
                ...(recent ? { created_at: MoreThan(cutoff) } : {}),
            }
            const [rows, total] = await this.assets().findAndCount({
                where,
                order: { created_at: "DESC" },
                skip: (page - 1) * limit,
                take: limit,
            })
            return res.json({
                status: true,
                data: { items: rows.map((row) => this.present(row)), page, limit, total },
            })
        } catch {
            return res.status(500).json({ status: false, message: "Could not load the image library" })
        }
    }

    public upload = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        try {
            const file = req.file
            if (!file) return res.status(400).json({ status: false, message: "Choose an image to upload" })
            if (!ALLOWED.has(file.mimetype) || file.size > MAX_BYTES) {
                return res.status(400).json({ status: false, message: "Use a JPG, PNG, WEBP, or GIF under 8 MB" })
            }
            const uploaded = await uploadToS3(file, `LockerStudio/library/${ownerId}`)
            try {
                const saved = await this.assets().save(this.assets().create({
                    owner_id: ownerId,
                    filename: file.originalname.slice(0, 255),
                    storage_key: uploaded.key,
                    url: uploaded.url,
                    mime_type: file.mimetype,
                    file_size: file.size,
                }))
                return res.status(201).json({ status: true, data: this.present(saved) })
            } catch (error) {
                await deleteFromS3(uploaded.key)
                throw error
            }
        } catch {
            return res.status(500).json({ status: false, message: "Could not upload the image" })
        }
    }

    public remove = async (req: CustomRequest, res: Response) => {
        const ownerId = this.ownerId(req, res)
        if (ownerId == null) return
        try {
            const id = Number(req.params.id)
            const asset = await this.assets().findOne({ where: { id, owner_id: ownerId } })
            if (!asset) return res.status(404).json({ status: false, message: "Image not found" })

            const designs = await this.designs().find()
            const usedInDesign = designs.some((design) => documentUsesAsset(design.document, asset.url, asset.storage_key))
            const versions = await this.versions().find()
            const usedInVersion = versions.some((version) => documentUsesAsset(version.document, asset.url, asset.storage_key))
            const templates = await this.templates().find()
            const usedInTemplate = templates.some((template) =>
                documentUsesAsset(template.document, asset.url, asset.storage_key)
                || template.thumbnail_url === asset.url
                || template.cover_url === asset.url,
            )
            if (usedInDesign || usedInVersion || usedInTemplate) {
                return res.status(409).json({
                    status: false,
                    message: "This image is used in a design or template and cannot be deleted",
                })
            }

            await this.assets().delete({ id: asset.id, owner_id: ownerId })
            await deleteFromS3(asset.storage_key)
            return res.json({ status: true, data: { id: asset.id } })
        } catch {
            return res.status(500).json({ status: false, message: "Could not delete the image" })
        }
    }
}

export default StudioAssetController
