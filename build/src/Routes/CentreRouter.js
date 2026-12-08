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
const CentreController_1 = __importDefault(require("../controllers/CentreController"));
const pagination_1 = require("../middleware/pagination");
const trimMiddleware_1 = require("../middleware/trimMiddleware");
const CentreRoutes = express.Router();
const Controller = new CentreController_1.default();
CentreRoutes.post('/', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.CreateCentre);
CentreRoutes.get('/', (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.GetCentres);
CentreRoutes.get('/:id', (0, verifyToken_1.authorizeRoles)(), Controller.GetCentre);
CentreRoutes.put('/:id', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.UpdateCentre);
CentreRoutes.post('/:id/activate', (0, verifyToken_1.authorizeRoles)(), Controller.ActivateCentre);
CentreRoutes.post('/:id/suspend', (0, verifyToken_1.authorizeRoles)(), Controller.SuspendCentre);
CentreRoutes.post('/:id/assign-admin', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.AssignAdminToCentre);
CentreRoutes.post('/:id/remove-admin', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.RemoveAdminFromCentre);
CentreRoutes.put('/:id/admins', (0, verifyToken_1.authorizeRoles)(), trimMiddleware_1.trimMiddleware, Controller.SetCentreAdmins);
CentreRoutes.get('/by-user/:userId', (0, verifyToken_1.authorizeRoles)(), Controller.GetUserCentres);
CentreRoutes.get('/:id/users', (0, verifyToken_1.authorizeRoles)(), Controller.GetCentreUsers);
exports.default = CentreRoutes;
//# sourceMappingURL=CentreRouter.js.map