"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamicFileUpload = exports.multipleFileUpload = exports.singleFileUpload = void 0;
const multer_1 = __importDefault(require("multer"));
const storage = multer_1.default.memoryStorage();
const upload = (0, multer_1.default)({ storage: storage });
const singleFileUpload = (fieldName) => {
    return upload.single(fieldName);
};
exports.singleFileUpload = singleFileUpload;
const multipleFileUpload = (fieldName, maxCount) => {
    return upload.array(fieldName, maxCount);
};
exports.multipleFileUpload = multipleFileUpload;
const dynamicFileUpload = () => {
    return upload.any(); // Accepts any files from any fields
};
exports.dynamicFileUpload = dynamicFileUpload;
//# sourceMappingURL=multer.js.map