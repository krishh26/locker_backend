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
const CpdController_1 = __importDefault(require("../controllers/CpdController"));
const verifyToken_1 = require("../middleware/verifyToken");
const cpdRoutes = express.Router();
const Controller = new CpdController_1.default();
cpdRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(), Controller.createCpd);
cpdRoutes.patch("/update", (0, verifyToken_1.authorizeRoles)(), Controller.updateCpd);
cpdRoutes.get("/get/:user_id", (0, verifyToken_1.authorizeRoles)(), Controller.getCpd);
cpdRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteCpd);
//Activity routes
cpdRoutes.post("/activity/create", (0, verifyToken_1.authorizeRoles)(), Controller.createActivity);
cpdRoutes.patch("/activity/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateActivity);
cpdRoutes.delete("/activity/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteActivity);
//Evaluation routes
cpdRoutes.post("/evaluation/create", (0, verifyToken_1.authorizeRoles)(), Controller.createEvaluation);
cpdRoutes.patch("/evaluation/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateEvaluation);
cpdRoutes.delete("/evaluation/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteEvaluation);
//Reflection routes
cpdRoutes.post("/reflection/create", (0, verifyToken_1.authorizeRoles)(), Controller.createReflection);
cpdRoutes.patch("/reflection/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateReflection);
cpdRoutes.delete("/reflection/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteReflection);
//learner CPD
cpdRoutes.post("/learner/create", (0, verifyToken_1.authorizeRoles)(), Controller.createLearnerCpd);
cpdRoutes.get("/learner/list", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerCpdList);
cpdRoutes.patch("/learner/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateLearnerCpd);
cpdRoutes.get("/learner/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getLearnerCpdDetail);
cpdRoutes.delete("/learner/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteLearnerCpd);
//learner CPD exportAdd commentMore actions
cpdRoutes.get("/learner/export/csv", (0, verifyToken_1.authorizeRoles)(), Controller.exportLearnerCpdCsv);
cpdRoutes.get("/learner/export/pdf", (0, verifyToken_1.authorizeRoles)(), Controller.exportLearnerCpdPdf);
exports.default = cpdRoutes;
//# sourceMappingURL=CpdRouter.js.map