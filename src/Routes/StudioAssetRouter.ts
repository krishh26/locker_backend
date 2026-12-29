import * as express from "express"
import multer from "multer"
import { authorizeRoles } from "../middleware/verifyToken"
import { UserRole } from "../util/constants"
import StudioAssetController from "../controllers/StudioAssetController"

const router = express.Router()
const controller = new StudioAssetController()
const editors = [
    UserRole.Admin,
    UserRole.MasterAdmin,
    UserRole.OrganisationAdmin,
    UserRole.CentreAdmin,
]
const uploadImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 8_000_000 },
}).single("file")

router.get("/", authorizeRoles(...editors), controller.list)
router.post("/", authorizeRoles(...editors), (req, res, next) => {
    uploadImage(req, res, (error) => {
        if (error) {
            return res.status(400).json({ status: false, message: "Use a JPG, PNG, WEBP, or GIF under 8 MB" })
        }
        next()
    })
}, controller.upload)
router.delete("/:id", authorizeRoles(...editors), controller.remove)

export default router
