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
const multer_1 = __importDefault(require("multer"));
const TicketController_1 = __importDefault(require("../controllers/TicketController"));
const verifyToken_1 = require("../middleware/verifyToken");
const pagination_1 = require("../middleware/pagination");
const ticketRoutes = express.Router();
const Controller = new TicketController_1.default();
const ticketCreateMulter = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024, files: 5 },
});
function ticketCreateMultipart(req, res, next) {
    const ct = req.headers["content-type"] || "";
    if (ct.includes("multipart/form-data")) {
        return ticketCreateMulter.any()(req, res, next);
    }
    next();
}
ticketRoutes.post("/create", (0, verifyToken_1.authorizeRoles)(), ticketCreateMultipart, Controller.createTicket.bind(Controller));
ticketRoutes.get("/list", (0, verifyToken_1.authorizeRoles)(), pagination_1.paginationMiddleware, Controller.getTicketList.bind(Controller));
ticketRoutes.get("/assignable-users", (0, verifyToken_1.authorizeRoles)(), Controller.getAssignableUsers.bind(Controller));
ticketRoutes.get("/:id", (0, verifyToken_1.authorizeRoles)(), Controller.getTicketById.bind(Controller));
ticketRoutes.patch("/update/:id", (0, verifyToken_1.authorizeRoles)(), Controller.updateTicket.bind(Controller));
ticketRoutes.delete("/delete/:id", (0, verifyToken_1.authorizeRoles)(), Controller.deleteTicket.bind(Controller));
ticketRoutes.post("/:id/comment", (0, verifyToken_1.authorizeRoles)(), Controller.addComment.bind(Controller));
ticketRoutes.post("/:id/attachment", (0, verifyToken_1.authorizeRoles)(), Controller.addAttachment.bind(Controller));
exports.default = ticketRoutes;
//# sourceMappingURL=TicketRouter.js.map