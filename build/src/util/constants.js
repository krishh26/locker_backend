"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHighestPriorityRole = exports.rolePriority = exports.SocketDomain = exports.CourseType = exports.CourseCoretype = exports.CourseStatus = exports.TimeLogType = exports.TimeLogActivityType = exports.NotificationType = exports.UserStatus = exports.ChatEventEnum = exports.AssessmentStatus = exports.AssessmentMethod = exports.Gender = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["MasterAdmin"] = "MasterAdmin";
    UserRole["PhoenixTeam"] = "PhoenixTeam";
    UserRole["AccountManager"] = "AccountManager";
    UserRole["OrganisationAdmin"] = "OrganisationAdmin";
    UserRole["CentreAdmin"] = "CentreAdmin";
    UserRole["Learner"] = "Learner";
    UserRole["EQA"] = "EQA";
    UserRole["IQA"] = "IQA";
    UserRole["LIQA"] = "LIQA";
    UserRole["Employer"] = "Employer";
    UserRole["Trainer"] = "Trainer";
    UserRole["LineManager"] = "Line Manager";
    UserRole["Admin"] = "Admin";
})(UserRole || (exports.UserRole = UserRole = {}));
var Gender;
(function (Gender) {
    Gender["Male"] = "Male";
    Gender["Female"] = "Female";
    Gender["NonBinary"] = "Non-Binary";
    Gender["Other"] = "Other";
})(Gender || (exports.Gender = Gender = {}));
var AssessmentMethod;
(function (AssessmentMethod) {
    AssessmentMethod["Obs"] = "Obs";
    AssessmentMethod["PA"] = "PA";
    AssessmentMethod["ET"] = "ET";
    AssessmentMethod["PD"] = "PD";
    AssessmentMethod["I"] = "I";
    AssessmentMethod["QnA"] = "Q&A";
    AssessmentMethod["P"] = "P";
    AssessmentMethod["RA"] = "RA";
    AssessmentMethod["WT"] = "WT";
    AssessmentMethod["PE"] = "PE";
    AssessmentMethod["SI"] = "SI";
    AssessmentMethod["OT"] = "OT";
    AssessmentMethod["RPL"] = "RPL";
})(AssessmentMethod || (exports.AssessmentMethod = AssessmentMethod = {}));
var AssessmentStatus;
(function (AssessmentStatus) {
    AssessmentStatus["Fully"] = "Fully Complete";
    AssessmentStatus["Partially"] = "Partially Complete";
    AssessmentStatus["NotStarted"] = "Not Started";
})(AssessmentStatus || (exports.AssessmentStatus = AssessmentStatus = {}));
exports.ChatEventEnum = {
    CONNECTED_EVENT: "connected",
    DISCONNECT_EVENT: "disconnect",
    NOTIFICATION: "notification",
};
var UserStatus;
(function (UserStatus) {
    UserStatus["Active"] = "Active";
    UserStatus["InActive"] = "InActive";
})(UserStatus || (exports.UserStatus = UserStatus = {}));
var NotificationType;
(function (NotificationType) {
    NotificationType["Notification"] = "notification";
    NotificationType["News"] = "news";
    NotificationType["Allocation"] = "allocation";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
var TimeLogActivityType;
(function (TimeLogActivityType) {
    TimeLogActivityType["VirtualTrainingSession"] = "Virtual Training Session";
    TimeLogActivityType["TraditionalFace_to_facesession"] = "Traditional face-to-face session";
    TimeLogActivityType["Trainerorassessorledtraining"] = "Trainer or assessor led training";
    TimeLogActivityType["Electronicordistancelearningorself_study"] = "Electronic or distance learning, or self-study";
    TimeLogActivityType["Coachingormentoring"] = "Coaching or mentoring";
    TimeLogActivityType["Guidedlearningwithnotrainer_assessorpresent"] = "Guided learning with no trainer/assessor present";
    TimeLogActivityType["Gainingtechnicalexperiencebydoingmyjob"] = "Gaining technical experience by doing my job";
    TimeLogActivityType["Review_feedback_support"] = "Review/feedback/support";
    TimeLogActivityType["Assessmentorexamination"] = "Assessment or examination";
    TimeLogActivityType["Other"] = "Other";
    TimeLogActivityType["Furloughed"] = "Furloughed";
})(TimeLogActivityType || (exports.TimeLogActivityType = TimeLogActivityType = {}));
var TimeLogType;
(function (TimeLogType) {
    TimeLogType["NotApplicable"] = "Not Applicable";
    TimeLogType["OnTheJob"] = "On the job";
    TimeLogType["OffTheJob"] = "Off the job";
})(TimeLogType || (exports.TimeLogType = TimeLogType = {}));
var CourseStatus;
(function (CourseStatus) {
    CourseStatus["AwaitingInduction"] = "Awaiting Induction";
    CourseStatus["Certificated"] = "Certificated";
    CourseStatus["Completed"] = "Completed";
    CourseStatus["EarlyLeaver"] = "Early Leaver";
    CourseStatus["Exempt"] = "Exempt";
    CourseStatus["InTraining"] = "In Training";
    CourseStatus["IQAApproved"] = "IQA Approved";
    CourseStatus["TrainingSuspended"] = "Training Suspended";
    CourseStatus["Transferred"] = "Transferred";
})(CourseStatus || (exports.CourseStatus = CourseStatus = {}));
var CourseCoretype;
(function (CourseCoretype) {
    CourseCoretype["Qualification"] = "Qualification";
    CourseCoretype["Standard"] = "Standard";
    CourseCoretype["Gateway"] = "Gateway";
})(CourseCoretype || (exports.CourseCoretype = CourseCoretype = {}));
var CourseType;
(function (CourseType) {
    CourseType["BtecNational"] = "Btec National";
    CourseType["FunctionalSkillsMaths"] = "Functional Skills - Maths";
    CourseType["FunctionalSkillsEnglish"] = "Functional Skills English";
    CourseType["Diploma"] = "Diploma";
    CourseType["RQF"] = "RQF";
})(CourseType || (exports.CourseType = CourseType = {}));
exports.SocketDomain = {
    Notification: "notification",
    Message: "message",
    CourseAllocation: "Course Allocation",
    MessageSend: "Message Send",
    MessageUpdate: "Message Update",
    MessageDelete: "Message Delete",
    SessionCreate: "Session Create",
    InnovationChat: "Innovation Chat",
};
exports.rolePriority = [
    UserRole.MasterAdmin,
    UserRole.PhoenixTeam,
    UserRole.AccountManager,
    UserRole.OrganisationAdmin,
    UserRole.CentreAdmin,
    UserRole.Admin, UserRole.MasterAdmin, UserRole.OrganisationAdmin, UserRole.CentreAdmin,
    UserRole.Trainer,
    UserRole.LineManager,
    UserRole.Employer,
    UserRole.LIQA,
    UserRole.IQA,
    UserRole.EQA,
    UserRole.Learner
];
function getHighestPriorityRole(roles) {
    for (const role of exports.rolePriority) {
        if (roles.includes(role)) {
            return role;
        }
    }
    return null;
}
exports.getHighestPriorityRole = getHighestPriorityRole;
//# sourceMappingURL=constants.js.map