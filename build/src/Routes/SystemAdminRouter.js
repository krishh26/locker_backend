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
const constants_1 = require("../util/constants");
const verifyToken_1 = require("../middleware/verifyToken");
const SystemAdminController_1 = __importDefault(require("../controllers/SystemAdminController"));
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const SystemAdminRoutes = express.Router();
const Controller = new SystemAdminController_1.default();
SystemAdminRoutes.post('/', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.CreateSystemAdmin);
SystemAdminRoutes.get('/', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.GetSystemAdmins);
SystemAdminRoutes.get('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.GetSystemAdmin);
SystemAdminRoutes.put('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.UpdateSystemAdmin);
SystemAdminRoutes.post('/:id/activate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.ActivateSystemAdmin);
SystemAdminRoutes.post('/:id/deactivate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.DeactivateSystemAdmin);
SystemAdminRoutes.post('/assign-role', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.AssignMasterAdminRole);
SystemAdminRoutes.post('/remove-role', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.RemoveMasterAdminRole);
SystemAdminRoutes.post('/:id/protect', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.ProtectMasterAdmin);
exports.default = SystemAdminRoutes;
//# sourceMappingURL=SystemAdminRouter.js.map