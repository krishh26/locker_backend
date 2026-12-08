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
const AuditLogController_1 = __importDefault(require("../controllers/AuditLogController"));
const pagination_1 = require("../middleware/pagination");
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const AuditLogRoutes = express.Router();
const Controller = new AuditLogController_1.default();
// Internal logging endpoints (called by other controllers)
AuditLogRoutes.post('/system-action', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.LogSystemAction);
AuditLogRoutes.post('/account-manager-action', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.LogAccountManagerAction);
AuditLogRoutes.post('/organisation-change', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.LogOrganisationChange);
AuditLogRoutes.post('/access-change', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.LogAccessChange);
// Query endpoints
AuditLogRoutes.get('/', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.GetAuditLogs);
AuditLogRoutes.get('/:id', (0, verifyToken_1.authorizeRoles)(), Controller.GetAuditLog);
exports.default = AuditLogRoutes;
//# sourceMappingURL=AuditLogRouter.js.map