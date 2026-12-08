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
const SessionReminderSettingController_1 = __importDefault(require("../controllers/SessionReminderSettingController"));
const constants_1 = require("../util/constants");
const router = express.Router();
const controller = new SessionReminderSettingController_1.default();
const adminRoles = [
    constants_1.UserRole.MasterAdmin,
    constants_1.UserRole.PhoenixTeam,
    constants_1.UserRole.OrganisationAdmin,
    constants_1.UserRole.CentreAdmin,
    constants_1.UserRole.Admin,
];
router.get("/reminders", (0, verifyToken_1.authorizeRoles)(), controller.list.bind(controller));
router.post("/reminders", (0, verifyToken_1.authorizeRoles)(...adminRoles), controller.create.bind(controller));
router.patch("/reminders/:id", (0, verifyToken_1.authorizeRoles)(...adminRoles), controller.update.bind(controller));
router.delete("/reminders/:id", (0, verifyToken_1.authorizeRoles)(...adminRoles), controller.remove.bind(controller));
exports.default = router;
//# sourceMappingURL=SessionSettingsRouter.js.map