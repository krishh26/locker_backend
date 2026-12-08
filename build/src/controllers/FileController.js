"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const aws_1 = require("../util/aws");
class FileController {
    async uploadSingleFile(req, res) {
        try {
            const { folder } = req.body;
            if (!req.file) {
                return res.status(400).json({
                    message: "File Required",
                    status: false
                });
            }
            const file = await (0, aws_1.uploadToS3)(req.file, folder);
            return res.status(200).json({
                message: 'File upload successfully',
                status: true,
                data: file
            });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
    async uploadMultipleFile(req, res) {
        try {
            const { folder } = req.body;
            if (!req.files) {
                return res.status(400).json({
                    message: "File Required",
                    status: false
                });
            }
            const files = await (0, aws_1.uploadMultipleFilesToS3)(req.files, folder);
            return res.status(200).json({
                message: 'Files upload successfully',
                status: true,
                data: files
            });
        }
        catch (error) {
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
    async getFile(req, res) {
        try {
            const response = await fetch(req.query.file);
            if (!response.ok) {
                throw new Error('Failed to fetch file');
            }
            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
            res.send(buffer);
        }
        catch (error) {
            console.log(error);
            return res.status(500).json({ message: 'Internal server error' });
        }
    }
}
exports.default = FileController;
//# sourceMappingURL=FileController.js.map