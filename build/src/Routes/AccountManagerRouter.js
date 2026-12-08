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
const AccountManagerController_1 = __importDefault(require("../controllers/AccountManagerController"));
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const AccountManagerRoutes = express.Router();
const Controller = new AccountManagerController_1.default();
AccountManagerRoutes.post('/', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.CreateAccountManager);
AccountManagerRoutes.get('/', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.GetAccountManagers);
AccountManagerRoutes.get('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.GetAccountManager);
AccountManagerRoutes.put('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.UpdateAccountManager);
AccountManagerRoutes.post('/:id/activate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.ActivateAccountManager);
AccountManagerRoutes.post('/:id/deactivate', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.DeactivateAccountManager);
AccountManagerRoutes.post('/assign-organisations', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.AssignOrganisations);
AccountManagerRoutes.post('/remove-organisation', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), trimMiddleware_1.trimMiddleware, Controller.RemoveOrganisationAssignment);
AccountManagerRoutes.get('/:id/organisations', (0, verifyToken_1.authorizeRoles)(), Controller.GetAssignedOrganisations);
AccountManagerRoutes.delete('/:id', (0, verifyToken_1.authorizeRoles)(constants_1.UserRole.MasterAdmin), Controller.DeleteAccountManager);
exports.default = AccountManagerRoutes;
//# sourceMappingURL=AccountManagerRouter.js.map