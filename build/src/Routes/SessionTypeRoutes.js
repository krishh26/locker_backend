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
const SessionTypeController_1 = __importDefault(require("../controllers/SessionTypeController"));
const router = express.Router();
router.post("/create", (0, verifyToken_1.authorizeRoles)(), SessionTypeController_1.default.create);
router.put("/update/:id", (0, verifyToken_1.authorizeRoles)(), SessionTypeController_1.default.update);
router.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(), SessionTypeController_1.default.delete);
router.get("/list", (0, verifyToken_1.authorizeRoles)(), SessionTypeController_1.default.list);
router.patch("/reorder", (0, verifyToken_1.authorizeRoles)(), SessionTypeController_1.default.reorder);
exports.default = router;
//# sourceMappingURL=SessionTypeRoutes.js.map