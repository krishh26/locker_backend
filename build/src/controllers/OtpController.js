"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../data-source");
const mailSend_1 = require("../util/mailSend");
const Otp_entity_1 = require("../entity/Otp.entity");
const otpValid_1 = require("../util/otpValid");
const User_entity_1 = require("../entity/User.entity");
class OtpController {
    async sendOTP(req, res) {
        try {
            const otpRepository = data_source_1.AppDataSource.getRepository(Otp_entity_1.Otp);
            const userRepository = data_source_1.AppDataSource.getRepository(User_entity_1.User);
            const { email } = req.body;
            if (!email) {
                return res.status(400).json({
                    message: "Email field required",
                    status: false
                });
            }
            const user = await userRepository.findOne({ where: { email } });
            if (!user) {
                return res.status(404).json({
                    message: "User does not exist",
                    status: false
                });
            }
            const sendmail = await (0, mailSend_1.sendOtpByEmail)(email);
            if (!sendmail) {
                return res.status(532).json({
                    message: "Failed to send email",
                    status: false
                });
            }
            const existingOtp = await otpRepository.findOne({ where: { email } });
            if (existingOtp) {
                existingOtp.otp = sendmail;
                await otpRepository.save(existingOtp);
            }
            else {
                const otp = await otpRepository.create({ email, otp: sendmail });
                await otpRepository.save(otp);
            }
            return res.status(200).json({
                message: "OTP send successfully",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
    async validateOTP(req, res) {
        try {
            const otpRepository = data_source_1.AppDataSource.getRepository(Otp_entity_1.Otp);
            const { email, otp } = req.body;
            if (!email || !otp) {
                return res.status(400).json({
                    message: "Email and OTP field required",
                    status: false
                });
            }
            const storeOtp = await otpRepository.findOne({ where: { email } });
            if (!storeOtp) {
                return res.status(404).json({
                    message: "OTP not found",
                    statotpus: false
                });
            }
            if (otp !== storeOtp.otp) {
                return res.status(402).json({
                    message: "OTP invalid",
                    statotpus: false
                });
            }
            const expired = (0, otpValid_1.isOtpExpired)(storeOtp.updated_at);
            if (expired) {
                return res.status(402).json({
                    message: "OTP expired",
                    statotpus: false
                });
            }
            return res.status(200).json({
                message: "Valid OTP",
                status: true
            });
        }
        catch (error) {
            return res.status(500).json({
                message: "Internal Server Error",
                status: false
            });
        }
    }
}
exports.default = OtpController;
//# sourceMappingURL=OtpController.js.map