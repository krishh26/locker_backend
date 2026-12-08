"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isOtpExpired = void 0;
const isOtpExpired = (otpTimestamp) => {
    const currentUtcTime = new Date();
    otpTimestamp.setMinutes(otpTimestamp.getMinutes() - otpTimestamp.getTimezoneOffset());
    const expirationTimeLimit = 120;
    const timeDifferenceInSeconds = Math.floor((currentUtcTime.getTime() - otpTimestamp.getTime()) / 1000);
    const isExpired = timeDifferenceInSeconds > expirationTimeLimit;
    return isExpired;
};
exports.isOtpExpired = isOtpExpired;
//# sourceMappingURL=otpValid.js.map