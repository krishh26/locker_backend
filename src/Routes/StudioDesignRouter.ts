import * as express from "express"
import { authorizeRoles } from "../middleware/verifyToken"
import { UserRole } from "../util/constants"
import StudioDesignController from "../controllers/StudioDesignController"

const router = express.Router()
const controller = new StudioDesignController()
const editors = [
    UserRole.Admin,
    UserRole.MasterAdmin,
    UserRole.OrganisationAdmin,
    UserRole.CentreAdmin,
]

router.post("/", authorizeRoles(...editors), controller.create)
router.get("/", authorizeRoles(...editors), controller.list)
router.get("/fonts", authorizeRoles(...editors), controller.listFonts)
router.get("/canva-import/capability", authorizeRoles(...editors), controller.canvaCapability)
router.post("/canva-import/inspect", authorizeRoles(...editors), controller.canvaInspect)
router.get("/:id/versions", authorizeRoles(...editors), controller.listVersions)
router.post("/:id/restore", authorizeRoles(...editors), controller.restore)
router.post("/:id/duplicate", authorizeRoles(...editors), controller.duplicate)
router.post("/:id/exports", authorizeRoles(...editors), controller.startExport)
router.get("/:id/exports/:exportId", authorizeRoles(...editors), controller.exportStatus)
router.get("/:id/exports/:exportId/download", authorizeRoles(...editors), controller.exportDownload)
router.get("/:id", authorizeRoles(...editors), controller.getOne)
router.patch("/:id", authorizeRoles(...editors), controller.update)

export default router
