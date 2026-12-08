"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const SessionLearnerActionController_1 = require("../controllers/SessionLearnerActionController");
const verifyToken_1 = require("../middleware/verifyToken");
const multer_1 = require("../util/multer");
const router = (0, express_1.Router)();
const sessionLearnerActionController = new SessionLearnerActionController_1.SessionLearnerActionController();
// Create action (S3 file data in request body)
router.post('/create', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.createAction);
// Upload file to existing action using action ID
router.post('/upload/:action_id', (0, verifyToken_1.authorizeRoles)(), (0, multer_1.singleFileUpload)('file'), sessionLearnerActionController.uploadFile);
// Get actions by learner plan
router.get('/trainer/:learner_plan_id', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.getActionsByLearnerPlan);
// Get actions by session
router.get('/session/:session_id', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.getActionsBySession);
// Update action (S3 file data in request body)
router.patch('/update/:id', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.updateAction);
// Delete action
router.delete('/delete/:id', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.deleteAction);
// Get options for dropdowns
router.get('/options', (0, verifyToken_1.authorizeRoles)(), sessionLearnerActionController.getActionOptions);
exports.default = router;
//# sourceMappingURL=SessionLearnerActionRouter.js.map