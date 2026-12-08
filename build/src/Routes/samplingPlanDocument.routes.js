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
const SamplingPlanDocumentController_1 = __importDefault(require("../controllers/SamplingPlanDocumentController"));
const multer_1 = __importDefault(require("multer"));
const SamplingDocRoutes = express.Router();
const upload = (0, multer_1.default)({ dest: "uploads/sampling_docs/" });
SamplingDocRoutes.post("/upload", upload.single("file"), SamplingPlanDocumentController_1.default.uploadSamplingPlanDocument);
SamplingDocRoutes.get("/list/:plan_detail_id", SamplingPlanDocumentController_1.default.getDocumentsByPlanDetail);
SamplingDocRoutes.delete("/delete/:id", SamplingPlanDocumentController_1.default.deleteSamplingPlanDocument);
exports.default = SamplingDocRoutes;
;
//# sourceMappingURL=samplingPlanDocument.routes.js.map