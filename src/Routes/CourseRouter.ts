import * as express from 'express';
import { singleFileUpload } from '../util/multer';
import CourseController from '../controllers/CourseController';
import FundingBandController from '../controllers/FundingBandController';
import { authorizeRoles } from '../middleware/verifyToken';
import { paginationMiddleware } from '../middleware/pagination';

const CourseRoutes = express.Router();

const Controller = new CourseController();

CourseRoutes.post("/convert", singleFileUpload("pdf"), Controller.GenerateCourse);
CourseRoutes.post("/create", authorizeRoles(), Controller.CreateCourse);
CourseRoutes.delete('/delete/:id', authorizeRoles(), Controller.DeleteCourse);
CourseRoutes.patch('/update/:id', authorizeRoles(), Controller.updateCourse);
CourseRoutes.post('/enrollment', authorizeRoles(), Controller.courseEnrollment);
CourseRoutes.get('/get/:id', authorizeRoles(), Controller.getCourse);
CourseRoutes.get('/list', authorizeRoles(), paginationMiddleware, Controller.getAllCourse);
CourseRoutes.get('/drop-down', authorizeRoles(), paginationMiddleware, Controller.getCourseList);
CourseRoutes.post('/add-from-library', authorizeRoles(), Controller.addFromGlobalToOrganisation);

CourseRoutes.post('/exclusion', authorizeRoles(), Controller.upsertCourseExclusion.bind(Controller));
CourseRoutes.get('/exclusion', authorizeRoles(), Controller.getCourseExclusions.bind(Controller));
CourseRoutes.delete('/exclusion', authorizeRoles(), Controller.deleteCourseExclusion.bind(Controller));

//user Course routes
CourseRoutes.get('/user/get', authorizeRoles(), Controller.getUserCourse);
CourseRoutes.delete('/user/delete/:id?', authorizeRoles(), Controller.deleteUserCourse);
CourseRoutes.patch('/user/update/:id', authorizeRoles(), Controller.updateUserCourse);
CourseRoutes.post('/user/assign-eqa', authorizeRoles(), Controller.updateEqaLearners);
CourseRoutes.get('/eqa/:eqa_id/assigned-learners', authorizeRoles(), Controller.getAssignedLearnersForEqa);
CourseRoutes.get('/eqa/:eqa_id/unassigned-learners', authorizeRoles(), Controller.getUnassignedLearnersForEqa);

// GET /api/v1/course/trainer/:trainer_id → get courses by trainer ID
CourseRoutes.get('/trainer/:trainer_id', authorizeRoles(), Controller.getCoursesByTrainer);

// Funding band routes for specific course
CourseRoutes.get('/:course_id/funding-band', authorizeRoles(), FundingBandController.getFundingBandsByCourse);

//Gateway questions
CourseRoutes.post('/gateway/:courseId/submit-answers', authorizeRoles(), Controller.submitGatewayAnswers);
CourseRoutes.patch('/gateway-response/:userCourseId/review', authorizeRoles(), Controller.reviewGatewayForUserCourse);

export default CourseRoutes;