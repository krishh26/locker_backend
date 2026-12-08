"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const FormReportService_1 = require("../services/FormReportService");
class ReportController {
    async getFieldOptions(req, res) {
        try {
            const formId = Number(req.params.formId);
            const data = await FormReportService_1.formReportService.getFieldOptions(formId, req.user, req);
            return res.status(200).json({
                message: 'Report field options fetched successfully',
                status: true,
                data,
            });
        }
        catch (e) {
            const err = e;
            if (err instanceof FormReportService_1.ReportValidationError) {
                return res.status(err.statusCode).json({
                    message: err.message,
                    status: false,
                });
            }
            return res.status(500).json({
                message: 'Internal Server Error',
                status: false,
                error: err?.message,
            });
        }
    }
    async generate(req, res) {
        try {
            const { formId, selectedFields } = req.body ?? {};
            await FormReportService_1.formReportService.streamFormReportExcel(res, Number(formId), selectedFields, req.user, req);
        }
        catch (e) {
            const err = e;
            if (err instanceof FormReportService_1.ReportValidationError) {
                if (!res.headersSent) {
                    return res.status(err.statusCode).json({
                        message: err.message,
                        status: false,
                    });
                }
                return;
            }
            console.error('Report generate error:', err);
            if (!res.headersSent) {
                return res.status(500).json({
                    message: 'Internal Server Error',
                    status: false,
                    error: err?.message,
                });
            }
        }
    }
}
exports.default = ReportController;
//# sourceMappingURL=ReportController.js.map