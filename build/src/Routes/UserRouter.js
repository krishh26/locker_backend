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
const UserController_1 = __importDefault(require("../controllers/UserController"));
const pagination_1 = require("../middleware/pagination");
const verifyToken_1 = require("../middleware/verifyToken");
const multer_1 = require("../util/multer");
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const constants_1 = require("../util/constants");
const userRoutes = express.Router();
const Controller = new UserController_1.default();
userRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin, constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.AccountManager), trimMiddleware_1.trimMiddleware, Controller.CreateUser);
userRoutes.get("/get", (0, verifyToken_1.authorizeRoles)(), Controller.GetUser);
userRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.UpdateUser);
userRoutes.post("/login", trimMiddleware_1.trimMiddleware, Controller.LoginUser);
userRoutes.post("/token", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin, constants_1.UserRole.Employer, constants_1.UserRole.EQA, constants_1.UserRole.IQA, constants_1.UserRole.LIQA, constants_1.UserRole.Trainer), Controller.getToken);
userRoutes.post("/updatepassword", trimMiddleware_1.trimMiddleware, Controller.UpdatePassword);
userRoutes.post("/password/change", (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.ChangePassword);
userRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.DeleteUser);
userRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.GetUserList);
userRoutes.post("/changerole", (0, verifyToken_1.authorizeRoles)(), Controller.ChangeUserRole);
userRoutes.get("/list/eqa", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getUserListForEQA);
userRoutes.post("/mail", (0, verifyToken_1.authorizeRoles)(), Controller.sendMail);
userRoutes.post("/password-mail", (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.Admin, constants_1.UserRole.MasterAdmin, constants_1.UserRole.OrganisationAdmin, constants_1.UserRole.CentreAdmin), Controller.mailPassword);
userRoutes.get('/line-managers', (0, verifyToken_1.authorizeRoles)(), Controller.getLineManagerCaseload);
userRoutes.get('/:id/pending-signatures', (0, verifyToken_1.authorizeRoles)(), Controller.getPendingSignatures);
userRoutes.get("/:id", (0, verifyToken_1.authorizeRoles)(), Controller.GetUserById);
// avatar routes
userRoutes.post("/avatar", (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)("avatar"), Controller.UploadAvatar);
exports.default = userRoutes;
//# sourceMappingURL=UserRouter.js.map