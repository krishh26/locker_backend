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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express = __importStar(require("express"));
const verifyToken_1 = require("../middleware/verifyToken");
const constants_1 = require("../util/constants");
const StudioDesignController_1 = __importDefault(require("../controllers/StudioDesignController"));
const router = express.Router();
const controller = new StudioDesignController_1.default();
const editors = [
    constants_1.UserRole.Admin,
    constants_1.UserRole.MasterAdmin,
    constants_1.UserRole.OrganisationAdmin,
    constants_1.UserRole.CentreAdmin,
];
router.post("/", (0, verifyToken_1.authorizeRoles)(...editors), controller.create);
router.get("/", (0, verifyToken_1.authorizeRoles)(...editors), controller.list);
router.get("/:id/versions", (0, verifyToken_1.authorizeRoles)(...editors), controller.listVersions);
router.post("/:id/restore", (0, verifyToken_1.authorizeRoles)(...editors), controller.restore);
router.post("/:id/duplicate", (0, verifyToken_1.authorizeRoles)(...editors), controller.duplicate);
router.post("/:id/exports", (0, verifyToken_1.authorizeRoles)(...editors), controller.startExport);
router.get("/:id/exports/:exportId", (0, verifyToken_1.authorizeRoles)(...editors), controller.exportStatus);
router.get("/:id/exports/:exportId/download", (0, verifyToken_1.authorizeRoles)(...editors), controller.exportDownload);
router.get("/:id", (0, verifyToken_1.authorizeRoles)(...editors), controller.getOne);
router.patch("/:id", (0, verifyToken_1.authorizeRoles)(...editors), controller.update);
exports.default = router;
//# sourceMappingURL=StudioDesignRouter.js.map