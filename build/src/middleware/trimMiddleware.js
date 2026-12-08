"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trimMiddleware = void 0;
const trimMiddleware = (req, res, next) => {
    Object.keys(req.body).forEach((key) => {
        if (typeof req.body[key] === 'string') {
            req.body[key] = req.body[key].trim();
            if (key === 'email') {
                req.body[key] = req.body[key].toLowerCase();
            }
        }
    });
    next();
};
exports.trimMiddleware = trimMiddleware;
//# sourceMappingURL=trimMiddleware.js.map