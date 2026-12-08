"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.presignDownload = exports.uploadPrivateObject = exports.deleteMultipleFromS3 = exports.deleteFromS3 = exports.uploadMultipleFilesToS3 = exports.uploadToS3 = exports.s3Client = void 0;
const client_s3_1 = require("@aws-sdk/client-s3");
const s3_request_presigner_1 = require("@aws-sdk/s3-request-presigner");
const mime_types_1 = __importDefault(require("mime-types"));
exports.s3Client = new client_s3_1.S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
});
const uploadToS3 = async (fileData, folderName) => {
    try {
        const contentType = mime_types_1.default.lookup(fileData.originalname) || "application/octet-stream";
        const key = `${folderName}/${Date.now()}_${fileData.originalname}`;
        const params = {
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: key,
            Body: fileData.buffer,
            ContentType: contentType,
        };
        const uploadCommand = new client_s3_1.PutObjectCommand(params);
        await exports.s3Client.send(uploadCommand);
        const s3Url = `https://${process.env.AWS_BUCKET_NAME}.s3.amazonaws.com/${key}`;
        return {
            key,
            url: s3Url,
        };
    }
    catch (error) {
        console.error("Error uploading file:", error);
        throw error;
    }
};
exports.uploadToS3 = uploadToS3;
const uploadMultipleFilesToS3 = async (files, folderName) => {
    try {
        const uploadResults = [];
        for (const file of files) {
            const result = await (0, exports.uploadToS3)(file, folderName);
            uploadResults.push(result);
        }
        console.log("All files uploaded successfully:", uploadResults);
        return uploadResults;
    }
    catch (error) {
        console.error("Error uploading files:", error);
        throw error;
    }
};
exports.uploadMultipleFilesToS3 = uploadMultipleFilesToS3;
const deleteFromS3 = async (obj) => {
    const key = typeof obj === "string" ? obj : obj?.key;
    if (!key || typeof key !== "string") {
        console.warn("deleteFromS3: missing key, skipping delete");
        return;
    }
    const params = {
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
    };
    try {
        const deleteCommand = new client_s3_1.DeleteObjectCommand(params);
        const response = await exports.s3Client.send(deleteCommand);
        return response;
    }
    catch (error) {
        console.error("Error deleting file:", error);
        throw error;
    }
};
exports.deleteFromS3 = deleteFromS3;
const deleteMultipleFromS3 = async (keys) => {
    const objectsToDelete = keys.map((key) => ({ Key: key }));
    const params = {
        Bucket: process.env.AWS_BUCKET_NAME,
        Delete: {
            Objects: objectsToDelete,
            Quiet: false,
        },
    };
    try {
        const deleteCommand = new client_s3_1.DeleteObjectsCommand(params);
        const response = await exports.s3Client.send(deleteCommand);
        console.log("Files deleted successfully:", response.Deleted);
        return response;
    }
    catch (error) {
        console.error("Error deleting files:", error);
        throw error;
    }
};
exports.deleteMultipleFromS3 = deleteMultipleFromS3;
const uploadPrivateObject = async (buffer, key, contentType) => {
    await exports.s3Client.send(new client_s3_1.PutObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        Body: buffer,
        ContentType: contentType,
    }));
    return key;
};
exports.uploadPrivateObject = uploadPrivateObject;
const presignDownload = async (key, filename) => {
    const command = new client_s3_1.GetObjectCommand({
        Bucket: process.env.AWS_BUCKET_NAME,
        Key: key,
        ResponseContentDisposition: `attachment; filename="${filename.replace(/"/g, "")}"`,
        ResponseContentType: "application/pdf",
    });
    return (0, s3_request_presigner_1.getSignedUrl)(exports.s3Client, command, { expiresIn: 120 });
};
exports.presignDownload = presignDownload;
//# sourceMappingURL=aws.js.map