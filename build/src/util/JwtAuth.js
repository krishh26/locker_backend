"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = exports.generateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const secret = process.env.SECRET_KEY;
const generateToken = (payload, expiration = '20d') => {
    return jsonwebtoken_1.default.sign(payload, secret, { expiresIn: expiration });
};
exports.generateToken = generateToken;
const verifyToken = (token) => {
    return new Promise(async (resolve, reject) => {
        await jsonwebtoken_1.default.verify(token, secret, (err, decoded) => {
            if (err) {
                reject(err);
            }
            else {
                resolve(decoded);
            }
        });
    });
};
exports.verifyToken = verifyToken;
//# sourceMappingURL=JwtAuth.js.map