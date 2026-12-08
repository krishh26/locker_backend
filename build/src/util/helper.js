"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userActive = void 0;
const constants_1 = require("./constants");
const userActive = (user) => {
    if (user.status !== constants_1.UserStatus.Active) {
        throw new Error("This user is Archived");
    }
};
exports.userActive = userActive;
//# sourceMappingURL=helper.js.map