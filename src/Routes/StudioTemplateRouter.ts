import * as express from "express"
import { authorizeRoles } from "../middleware/verifyToken"
import { UserRole } from "../util/constants"
import StudioTemplateController from "../controllers/StudioTemplateController"

const router = express.Router()
const controller = new StudioTemplateController()
const editors = [
    UserRole.Admin,
    UserRole.MasterAdmin,
    UserRole.OrganisationAdmin,
    UserRole.CentreAdmin,
]

router.get("/", authorizeRoles(...editors), controller.list)
router.get("/categories", authorizeRoles(...editors), controller.categories)
router.post("/", authorizeRoles(...editors), controller.create)
router.get("/:id", authorizeRoles(...editors), controller.getOne)
router.patch("/:id", authorizeRoles(...editors), controller.update)
router.delete("/:id", authorizeRoles(...editors), controller.remove)
router.post("/:id/duplicate", authorizeRoles(...editors), controller.duplicate)
router.post("/:id/use", authorizeRoles(...editors), controller.use)

export default router
