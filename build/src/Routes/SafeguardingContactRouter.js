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
const SafeguardingContactController_1 = __importDefault(require("../controllers/SafeguardingContactController"));
const safeguardingContactRoutes = express.Router();
const Controller = new SafeguardingContactController_1.default();
// Admin endpoints - Full CRUD operations
safeguardingContactRoutes.post('/admin/contacts', (0, verifyToken_1.authorizeRoles)(), Controller.upsertContact);
safeguardingContactRoutes.patch('/admin/contacts/:id', (0, verifyToken_1.authorizeRoles)(), Controller.updateContact);
safeguardingContactRoutes.get('/admin/contacts', (0, verifyToken_1.authorizeRoles)(), Controller.getAllContacts);
safeguardingContactRoutes.get('/admin/contacts/:id', (0, verifyToken_1.authorizeRoles)(), Controller.getContactById);
safeguardingContactRoutes.patch('/admin/contacts/:id/toggle', (0, verifyToken_1.authorizeRoles)(), Controller.toggleActive);
safeguardingContactRoutes.delete('/admin/contacts/:id', (0, verifyToken_1.authorizeRoles)(), Controller.deleteContact);
// General endpoints for viewing contacts (read-only access for other roles)
safeguardingContactRoutes.get('/contacts', (0, verifyToken_1.authorizeRoles)(), Controller.getAllContacts);
safeguardingContactRoutes.get('/contacts/:id', (0, verifyToken_1.authorizeRoles)(), Controller.getContactById);
exports.default = safeguardingContactRoutes;
//# sourceMappingURL=SafeguardingContactRouter.js.map