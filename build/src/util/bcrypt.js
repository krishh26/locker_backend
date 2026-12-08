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
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatePassword = exports.comparepassword = exports.bcryptpassword = void 0;
const bcrypt = __importStar(require("bcrypt"));
const bcryptpassword = async (Password) => {
    return new Promise((resolve, reject) => {
        bcrypt.hash(Password, 10, (err, hash) => {
            if (err) {
                console.error('Error hashing password', err);
                reject(err);
            }
            else {
                resolve(hash);
            }
        });
    });
};
exports.bcryptpassword = bcryptpassword;
const comparepassword = async (Password, hashPassword) => {
    return new Promise((resolve, reject) => {
        bcrypt.compare(Password, hashPassword, (err, result) => {
            if (err) {
                console.error('Error comparing passwords', err);
                reject(true);
            }
            else {
                resolve(result);
            }
        });
    });
};
exports.comparepassword = comparepassword;
const generatePassword = () => {
    const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()-_=+[{]}|;:,<.>/?';
    const allChars = uppercaseChars + lowercaseChars + numbers + symbols;
    let password = '';
    for (let i = 0; i < 8; i++) {
        const randomIndex = Math.floor(Math.random() * allChars.length);
        password += allChars[randomIndex];
    }
    return password;
};
exports.generatePassword = generatePassword;
//# sourceMappingURL=bcrypt.js.map