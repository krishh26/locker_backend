"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startScheduledJobs = exports.runBilReturnReminders = exports.runBilResumeInTraining = exports.runSessionReminders = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const data_source_1 = require("../data-source");
const nodemailer_1 = require("../util/nodemailer");
const LearnerPlan_entity_1 = require("../entity/LearnerPlan.entity");
const SessionReminderSetting_entity_1 = require("../entity/SessionReminderSetting.entity");
const UserCourse_entity_1 = require("../entity/UserCourse.entity");
const constants_1 = require("../util/constants");
const CANCELLED_PLAN = [
    LearnerPlan_entity_1.LearnerPlanAttendedStatus.Cancelled,
    LearnerPlan_entity_1.LearnerPlanAttendedStatus.CancelledbyAssessor,
    LearnerPlan_entity_1.LearnerPlanAttendedStatus.CancelledbyEmployer,
    LearnerPlan_entity_1.LearnerPlanAttendedStatus.LearnernotAttended,
];
const IST_OFFSET_MINUTES = 330;
/** Convert UTC Date to IST-shifted Date (for calendar-day logic only). */
function toIstDate(d) {
    return new Date(d.getTime() + IST_OFFSET_MINUTES * 60 * 1000);
}
/** Return IST calendar day boundary represented as a UTC-midnight Date. */
function istDay(d) {
    const ist = toIstDate(d);
    return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
}
function isSameIstDay(a, b) {
    const ua = istDay(a);
    const ub = istDay(b);
    return ua.getTime() === ub.getTime();
}
function utcDay(d) {
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
function isSameUtcDay(a, b) {
    const ua = utcDay(a);
    const ub = utcDay(b);
    return ua.getTime() === ub.getTime();
}
/** IST calendar day of learner plan start minus N days (when reminder emails should go out). */
function learnerPlanReminderSendDayIst(planStart, daysBefore) {
    const d = istDay(planStart);
    d.setUTCDate(d.getUTCDate() - daysBefore);
    return d;
}
/** IST calendar day minus N whole days (for BIL one-day-before reminder). */
function istCalendarDayMinusDays(d, days) {
    const base = istDay(d);
    base.setUTCDate(base.getUTCDate() - days);
    return base;
}
/** user_course.course is JSON; TypeORM types it as Object — read common name fields safely. */
function getUserCourseDisplayName(course) {
    if (!course || typeof course !== "object")
        return "—";
    const c = course;
    const name = c.course_name ?? c.name ?? c.courseName;
    return typeof name === "string" && name.trim() ? name.trim() : "—";
}
/**
 * Scheduled reminders for learner plans (not Session table).
 * Uses SessionReminderSetting (per organisation) via LearnerPlan.reminder_setting_id.
 */
async function runSessionReminders() {
    console.log("Running learner plan reminders");
    const learnerPlanRepo = data_source_1.AppDataSource.getRepository(LearnerPlan_entity_1.LearnerPlan);
    const reminderSettingRepo = data_source_1.AppDataSource.getRepository(SessionReminderSetting_entity_1.SessionReminderSetting);
    const todayIst = istDay(new Date());
    console.log("today(IST)", todayIst.toISOString().slice(0, 10));
    // Cron runs without user/token, so fetch full graph through joins.
    const plans = await learnerPlanRepo
        .createQueryBuilder("lp")
        .leftJoinAndSelect("lp.learners", "learner")
        .leftJoinAndSelect("learner.user_id", "user")
        .leftJoinAndSelect("learner.centre", "centre")
        .leftJoinAndSelect("learner.organisation", "organisation")
        .leftJoinAndSelect("lp.assessor_id", "assessor")
        .andWhere("lp.startDate IS NOT NULL") // start date should be greater than today
        .andWhere("lp.startDate > :today", { today: todayIst })
        .andWhere("(lp.reminder_email_sent_at IS NULL OR lp.trainer_reminder_email_sent_at IS NULL)")
        .getMany();
    console.log(`Learner plans considered for reminders: ${plans.length}`);
    const organisationIds = [...new Set(plans.flatMap((p) => (p.learners || []).map((l) => l.organisation_id).filter((x) => x != null)))];
    console.log("organisationIds", organisationIds);
    const orgSettings = organisationIds.length
        ? await reminderSettingRepo // is it join with learner plan instead of session table ? yes or no ?
            .createQueryBuilder("s")
            .where("s.is_active = true")
            .andWhere("s.organisation_id IN (:...orgIds)", { orgIds: organisationIds })
            .orderBy("s.days_before", "ASC")
            .getMany()
        : [];
    console.log("orgSettings", orgSettings);
    const orgSettingsMap = new Map();
    for (const s of orgSettings) {
        const arr = orgSettingsMap.get(s.organisation_id) || [];
        arr.push(s);
        orgSettingsMap.set(s.organisation_id, arr);
    }
    console.log("orgSettingsMap size", orgSettingsMap.size);
    for (const plan of plans) {
        console.log("plan", plan.learner_plan_id);
        if (plan.Attended && CANCELLED_PLAN.includes(plan.Attended)) {
            continue;
        }
        const learners = plan.learners || [];
        if (learners.length === 0) {
            continue;
        }
        const trainerName = `${plan.assessor_id?.first_name ?? ""} ${plan.assessor_id?.last_name ?? ""}`.trim() ||
            plan.assessor_id?.user_name ||
            "Trainer";
        const trainerEmail = plan.assessor_id?.email;
        const start = new Date(plan.startDate);
        const durationMinutes = Number(plan.Duration);
        const end = Number.isFinite(durationMinutes) ? new Date(start.getTime() + durationMinutes * 60 * 1000) : null;
        const dateText = start.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
        const startTimeText = start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
        const endTimeText = end
            ? end.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" })
            : "TBC";
        const sessionType = plan.type || "Training Session";
        let learnerAnySent = false;
        let trainerAnySent = false;
        // Resolve organisation from learners (validated mapping).
        const orgId = learners.find((l) => l.organisation_id && l.centre?.organisation_id === l.organisation_id)?.organisation_id ??
            null;
        const settings = orgId != null ? orgSettingsMap.get(orgId) || [] : [];
        // Learner reminder (send once per plan, based on matching learner-recipient setting for today).
        if (!plan.reminder_email_sent_at) {
            const learnerSetting = settings.find((s) => s.recipient === SessionReminderSetting_entity_1.SessionReminderRecipient.Learner && isSameIstDay(learnerPlanReminderSendDayIst(new Date(plan.startDate), Number(s.days_before)), todayIst));
            if (learnerSetting) {
                const daysBefore = Number(learnerSetting.days_before);
                const sentEmails = new Set();
                for (const learner of learners) {
                    if (!learner.organisation_id || !learner.centre_id || !learner.centre)
                        continue;
                    if (learner.centre.organisation_id !== learner.organisation_id)
                        continue;
                    const email = learner.email || learner.user_id?.email;
                    if (!email)
                        continue;
                    const emailKey = email.toLowerCase();
                    if (sentEmails.has(emailKey))
                        continue;
                    sentEmails.add(emailKey);
                    const learnerName = `${learner.first_name ?? ""} ${learner.last_name ?? ""}`.trim() || "Learner";
                    const subject = `Upcoming: Your training session is in ${daysBefore} day${daysBefore === 1 ? "" : "s"}!`;
                    const html = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
            <meta charset="UTF-8">
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Learner Reminder</title>
            </head>
            
            <body style="margin:0;padding:0;background-color:#eef6fc;">
            
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef6fc;">
            <tr>
            <td align="center" style="padding:28px 10px;">
            
            <!--[if mso]>
            <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0">
            <tr>
            <td>
            <![endif]-->
            
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background-color:#ffffff;">
            
            <!-- Header -->
            <tr>
            <td align="center" bgcolor="#2980b9" style="padding:36px 24px;">
            
            <img
            src="https://lockermedia.s3.amazonaws.com/undefined/1770038121918_locker.jpeg"
                alt="Locker Logo"
                width="140"
                border="0"
                style="display:block;width:140px;max-width:140px;height:auto;"
            >

            <div style="font-family:Arial, Helvetica, sans-serif;font-size:24px;line-height:32px;font-weight:bold;color:#ffffff;padding-top:14px;">
                ⏰ Learner Reminder
            </div>

        </td>
    </tr>

    <!-- Content -->
    <tr>
        <td style="padding:32px 28px;font-family:Arial, Helvetica, sans-serif;">

            <div style="font-size:16px;line-height:30px;color:#33475b;margin-bottom:20px;">
                Hello ${learnerName},
            </div>

            <div style="font-size:15px;line-height:28px;color:#546e8e;margin-bottom:20px;">
                This is a friendly reminder that you have a training session scheduled in ${daysBefore} day${daysBefore === 1 ? "" : "s"}.
            </div>

            <!-- Session Details -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff5fb;margin-top:20px;">
                <tr>
                    <td width="4" bgcolor="#2980b9" style="font-size:0;line-height:0;">&nbsp;</td>
                    <td style="padding:18px 20px;font-family:Arial, Helvetica, sans-serif;font-size:14px;line-height:24px;color:#3b5978;">
                        <strong>Trainer: </strong>
                        ${trainerName}
                        <br>

                        <strong>Date:</strong> ${dateText}<br>
                        <strong>Time:</strong> ${startTimeText} - ${endTimeText}<br>
                        <strong>Session Type:</strong> ${sessionType}
                    </td>
                </tr>
            </table>

            <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Please ensure you are prepared and ready for the session.
            </div>

            <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Best regards,<br>
                The Locker Team
            </div>

        </td>
    </tr>

    <!-- Footer -->
    <tr>
        <td style="padding:24px 28px 30px;background-color:#ffffff;font-family:Arial, Helvetica, sans-serif;font-size:13px;line-height:22px;color:#6b7f94;border-top:1px solid #e6eef5;">
            <div style="text-align:center;">
                This is an automated message from the Locker system. Please do not reply to this email.
            </div>

            <div style="text-align:center;font-size:12px;color:#999999;padding-top:8px;">
                © 2026 Locker. All rights reserved.
            </div>
        </td>
    </tr>

</table>

<!--[if mso]>
</td>
</tr>
</table>
<![endif]-->

</td>
</tr>
</table>

</body>
</html> `;
                    try {
                        console.log("email", email);
                        await (0, nodemailer_1.sendSimpleEmailAsync)(email, subject, html);
                        learnerAnySent = true;
                    }
                    catch (e) {
                        console.error("Learner reminder email failed:", email, e);
                    }
                }
            }
        }
        // Trainer reminder (send once per plan, based on matching trainer-recipient setting for today).
        if (!plan.trainer_reminder_email_sent_at && trainerEmail) {
            const trainerSetting = settings.find((s) => s.recipient === SessionReminderSetting_entity_1.SessionReminderRecipient.Trainer && isSameIstDay(learnerPlanReminderSendDayIst(new Date(plan.startDate), Number(s.days_before)), todayIst));
            if (trainerSetting) {
                const daysBefore = Number(trainerSetting.days_before);
                const subject = `Reminder: training session is in ${daysBefore} day${daysBefore === 1 ? "" : "s"} 🔒`;
                const html = `<!DOCTYPE html>
                <html lang="en">
                <head>
                <meta charset="UTF-8">
                <meta http-equiv="X-UA-Compatible" content="IE=edge">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Trainer Reminder</title>
                </head>
                
                <body style="margin:0;padding:0;background-color:#eef6fc;">
                
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef6fc;">
                <tr>
                <td align="center" style="padding:28px 10px;">
                
                <!--[if mso]>
                <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0">
                <tr>
                <td>
                <![endif]-->
                
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background-color:#ffffff;">
                
                <!-- Header -->
                <tr>
                <td align="center" bgcolor="#2980b9" style="padding:36px 24px;">
                
                <img
                src="https://lockermedia.s3.amazonaws.com/undefined/1770038121918_locker.jpeg"
                alt="Locker Logo"
                width="140"
                border="0"
                style="display:block;width:140px;max-width:140px;height:auto;"
                >
                
                <div style="font-family:Arial, Helvetica, sans-serif;font-size:24px;line-height:32px;font-weight:bold;color:#ffffff;padding-top:14px;">
                ⏰ Trainer Reminder
                </div>
                
                </td>
                </tr>
                
                <!-- Content -->
                <tr>
                <td style="padding:32px 28px;font-family:Arial, Helvetica, sans-serif;">
                
                <div style="font-size:16px;line-height:30px;color:#33475b;margin-bottom:20px;">
                Hello ${trainerName},
                </div>
                
                <div style="font-size:15px;line-height:28px;color:#546e8e;margin-bottom:20px;">
                This is a friendly reminder that you have a training session scheduled in ${daysBefore} day${daysBefore === 1 ? "" : "s"}.
                </div>
                
                <!-- Session Details -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff5fb;margin-top:20px;">
                <tr>
                <td width="4" bgcolor="#2980b9" style="font-size:0;line-height:0;">&nbsp;</td>
                <td style="padding:18px 20px;font-family:Arial, Helvetica, sans-serif;font-size:14px;line-height:24px;color:#3b5978;">
                <strong>Learner:</strong>
                ${learners.map((l) => `${l.first_name ?? ""} ${l.last_name ?? ""}`.trim() || "Learner").join(", ")}
                <br>
                
                <strong>Date:</strong> ${dateText}<br>
                <strong>Time:</strong> ${startTimeText} - ${endTimeText}<br>
                <strong>Session Type:</strong> ${sessionType}
                </td>
                </tr>
                </table>
                
                <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Please ensure you are prepared and ready for the session.
                </div>
                
                <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Best regards,<br>
                The Locker Team
                </div>
                
                </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                <td style="padding:24px 28px 30px;background-color:#ffffff;font-family:Arial, Helvetica, sans-serif;font-size:13px;line-height:22px;color:#6b7f94;border-top:1px solid #e6eef5;">
                <div style="text-align:center;">
                This is an automated message from the Locker system. Please do not reply to this email.
                </div>
                
                <div style="text-align:center;font-size:12px;color:#999999;padding-top:8px;">
                © 2026 Locker. All rights reserved.
                </div>
                </td>
                </tr>
                
                </table>
                
                <!--[if mso]>
                </td>
                </tr>
                </table>
                <![endif]-->
                
                </td>
                </tr>
                </table>
                
                </body>
                </html>`;
                try {
                    console.log("trainerEmail", trainerEmail);
                    await (0, nodemailer_1.sendSimpleEmailAsync)(trainerEmail, subject, html);
                    trainerAnySent = true;
                }
                catch (e) {
                    console.error("Trainer reminder email failed:", trainerEmail, e);
                }
            }
        }
        if (learnerAnySent || trainerAnySent) {
            if (learnerAnySent && !plan.reminder_email_sent_at)
                plan.reminder_email_sent_at = new Date();
            if (trainerAnySent && !plan.trainer_reminder_email_sent_at)
                plan.trainer_reminder_email_sent_at = new Date();
            await learnerPlanRepo.save(plan);
        }
    }
}
exports.runSessionReminders = runSessionReminders;
/**
 * Per-course BIL: status lives on user_course. When suspension period ends (bil_return_date),
 * move course back to In Training.
 */
async function runBilResumeInTraining() {
    const ucRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
    const todayIst = istDay(new Date());
    const suspended = await ucRepo
        .createQueryBuilder("uc")
        .where("uc.course_status = :status", { status: constants_1.CourseStatus.TrainingSuspended })
        .andWhere("uc.bil_return_date IS NOT NULL")
        .getMany();
    console.log("suspended", suspended.length);
    for (const uc of suspended) {
        console.log("uc", uc.user_course_id);
        const returnRaw = uc.bil_return_date;
        if (!returnRaw)
            continue;
        const returnDayIst = istDay(returnRaw instanceof Date ? returnRaw : new Date(returnRaw));
        if (todayIst.getTime() < returnDayIst.getTime())
            continue;
        console.log("returnDayIst", returnDayIst);
        uc.course_status = constants_1.CourseStatus.InTraining;
        uc.bil_return_date = null;
        uc.bil_return_reminder_sent_at = null;
        await ucRepo.save(uc);
    }
}
exports.runBilResumeInTraining = runBilResumeInTraining;
/**
 * Send one-day-before return reminder for suspended courses (user_course), not learner-level BIL.
 */
async function runBilReturnReminders() {
    const ucRepo = data_source_1.AppDataSource.getRepository(UserCourse_entity_1.UserCourse);
    const todayIst = istDay(new Date());
    console.log("todayIst", todayIst);
    const rows = await ucRepo
        .createQueryBuilder("uc")
        .innerJoinAndSelect("uc.learner_id", "learner")
        .leftJoinAndSelect("learner.user_id", "user")
        .leftJoinAndSelect("uc.trainer_id", "trainer")
        .where("uc.course_status = :status", { status: constants_1.CourseStatus.TrainingSuspended })
        .andWhere("uc.bil_return_date > :today", { today: todayIst })
        .getMany();
    console.log("rows", rows.length);
    for (const uc of rows) {
        console.log("uc", uc.user_course_id);
        if (!uc.bil_return_date)
            continue;
        console.log("uc.bil_return_date", uc.bil_return_date);
        const rawReturn = uc.bil_return_date instanceof Date ? uc.bil_return_date : new Date(uc.bil_return_date);
        const notifyDayIst = istCalendarDayMinusDays(rawReturn, 1);
        if (!isSameIstDay(notifyDayIst, todayIst))
            continue;
        console.log("notifyDayIst", notifyDayIst);
        const learner = uc.learner_id;
        const email = learner?.email || learner?.user_id?.email;
        if (!email)
            continue;
        console.log("email", email);
        const name = `${learner.first_name ?? ""} ${learner.last_name ?? ""}`.trim() || "Learner";
        const returnLabel = rawReturn.toISOString().slice(0, 10);
        const subject = "Reminder: return from Break in Learning";
        const courseName = getUserCourseDisplayName(uc.course);
        const trainerUser = uc.trainer_id;
        const trainerName = `${trainerUser?.first_name ?? ""} ${trainerUser?.last_name ?? ""}`.trim() || trainerUser?.user_name || "—";
        const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Break in Learning Return Reminder</title>
</head>

<body style="margin:0;padding:0;background-color:#eef6fc;">

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef6fc;">
<tr>
<td align="center" style="padding:28px 10px;">

<!--[if mso]>
<table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0">
<tr>
<td>
<![endif]-->

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;background-color:#ffffff;">

    <!-- Header -->
    <tr>
        <td align="center" bgcolor="#2980b9" style="padding:36px 24px;">

            <img
                src="https://lockermedia.s3.amazonaws.com/undefined/1770038121918_locker.jpeg"
                alt="Locker Logo"
                width="140"
                border="0"
                style="display:block;width:140px;max-width:140px;height:auto;"
            >

            <div style="font-family:Arial, Helvetica, sans-serif;font-size:24px;line-height:32px;font-weight:bold;color:#ffffff;padding-top:14px;">
                📌 Break in Learning Return Reminder
            </div>

        </td>
    </tr>

    <!-- Content -->
    <tr>
        <td style="padding:32px 28px;font-family:Arial, Helvetica, sans-serif;">

            <div style="font-size:16px;line-height:30px;color:#33475b;margin-bottom:20px;">
                Hello ${name},
            </div>

            <div style="font-size:15px;line-height:28px;color:#546e8e;margin-bottom:20px;">
                This is a reminder that your expected return date from Break in Learning is
                <strong>${returnLabel}</strong>.
            </div>

            <!-- Return Details -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eff5fb;margin-top:20px;">
                <tr>
                    <td width="4" bgcolor="#2980b9" style="font-size:0;line-height:0;">&nbsp;</td>
                    <td style="padding:18px 20px;font-family:Arial, Helvetica, sans-serif;font-size:14px;line-height:24px;color:#3b5978;">
                        <strong>Course Name:</strong> ${courseName}<br>
                        <strong>Trainer Name:</strong> ${trainerName}<br>
                        <strong>Return Date:</strong> ${returnLabel}
                    </td>
                </tr>
            </table>

            <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Please ensure all necessary arrangements are in place for the learner's return and continuation of training.
            </div>

            <div style="font-size:15px;line-height:28px;color:#33475b;margin-top:24px;">
                Best regards,<br>
                The Locker Team
            </div>

        </td>
    </tr>

    <!-- Footer -->
    <tr>
        <td style="padding:24px 28px 30px;background-color:#ffffff;font-family:Arial, Helvetica, sans-serif;font-size:13px;line-height:22px;color:#6b7f94;border-top:1px solid #e6eef5;">
            <div style="text-align:center;">
                This is an automated message from the Locker system. Please do not reply to this email.
            </div>

            <div style="text-align:center;font-size:12px;color:#999999;padding-top:8px;">
                © 2026 Locker. All rights reserved.
            </div>
        </td>
    </tr>

</table>

<!--[if mso]>
</td>
</tr>
</table>
<![endif]-->

</td>
</tr>
</table>

</body>
</html>`;
        try {
            console.log("email", email);
            await (0, nodemailer_1.sendSimpleEmailAsync)(email, subject, html);
            uc.bil_return_reminder_sent_at = new Date();
            await ucRepo.save(uc);
        }
        catch (e) {
            console.error("BIL reminder email failed:", email, e);
        }
    }
}
exports.runBilReturnReminders = runBilReturnReminders;
function startScheduledJobs() {
    const tz = process.env.CRON_TZ || undefined;
    const pattern = process.env.CRON_DAILY || "30 5 * * *";
    const opts = tz ? { timezone: tz } : {};
    node_cron_1.default.schedule(pattern, async () => {
        if (!data_source_1.AppDataSource.isInitialized)
            return;
        try {
            await runSessionReminders();
        }
        catch (e) {
            console.error("runSessionReminders:", e);
        }
        try {
            await runBilResumeInTraining();
        }
        catch (e) {
            console.error("runBilResumeInTraining:", e);
        }
        try {
            await runBilReturnReminders();
        }
        catch (e) {
            console.error("runBilReturnReminders:", e);
        }
    }, opts);
    console.log(`Scheduled jobs registered (pattern: ${pattern}${tz ? `, tz: ${tz}` : ""})`);
}
exports.startScheduledJobs = startScheduledJobs;
//# sourceMappingURL=scheduledJobs.js.map