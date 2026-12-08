"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRoles = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const getAuthUserId_1 = require("../util/getAuthUserId");
const secret = process.env.SECRET_KEY;
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        const BearerToken = req.header('authorization');
        if (BearerToken) {
            const tokenResult = jsonwebtoken_1.default.verify(BearerToken.slice(7), secret, (err, decoded) => {
                if (err) {
                    return null;
                }
                else {
                    return decoded;
                }
            });
            if (!tokenResult) {
                return res.status(401).json({
                    message: "Invalid token",
                    status: false
                });
            }
            const currentUnixTime = Math.floor(Date.now() / 1000);
            const { exp } = tokenResult;
            if (currentUnixTime > exp) {
                return res.status(401).json({
                    message: "Token expired",
                    status: false
                });
            }
            // console.log(tokenResult)
            const userRole = tokenResult.role;
            if (!userRole || (!roles.includes(userRole) && roles.length > 0)) {
                return res.status(403).json({
                    status: false,
                    message: `Role: ${userRole} is not allowed to access this resource`
                });
            }
            const canonicalId = (0, getAuthUserId_1.getAuthUserId)(tokenResult);
            if (canonicalId != null) {
                tokenResult.user_id = canonicalId;
            }
            req.tokenrole = tokenResult.role;
            req.user = tokenResult;
        }
        else {
            return res.status(401).json({
                message: "Unauthorized",
                status: false
            });
        }
        next();
    };
};
exports.authorizeRoles = authorizeRoles;
//# sourceMappingURL=verifyToken.js.map