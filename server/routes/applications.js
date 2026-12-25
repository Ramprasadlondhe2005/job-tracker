const express = require('express');
const applicationController = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  createApplicationSchema,
  updateApplicationSchema,
  statusPatchSchema,
  interviewCreateSchema,
  interviewUpdateSchema,
  noteSchema,
  bulkActionSchema,
} = require('../utils/validationSchemas');

const router = express.Router();

// All application routes are scoped to the authenticated user
router.use(protect);

// Static sub-routes MUST be declared before /:id
router.get('/stats', applicationController.getStats);
router.get('/export/csv', applicationController.exportCsv);
router.post('/import/csv', applicationController.importCsv);
router.post('/seed-sample', applicationController.seedSample);
router.patch('/bulk', validateBody(bulkActionSchema), applicationController.bulkAction);

router
  .route('/')
  .get(applicationController.getApplications)
  .post(validateBody(createApplicationSchema), applicationController.createApplication);

router
  .route('/:id')
  .get(applicationController.getApplication)
  .put(validateBody(updateApplicationSchema), applicationController.updateApplication)
  .delete(applicationController.deleteApplication);

router.patch('/:id/status', validateBody(statusPatchSchema), applicationController.updateStatus);
router.post('/:id/notes', validateBody(noteSchema), applicationController.addNote);

router.post('/:id/interviews', validateBody(interviewCreateSchema), applicationController.addInterview);
router
  .route('/:id/interviews/:roundId')
  .put(validateBody(interviewUpdateSchema), applicationController.updateInterview)
  .delete(applicationController.deleteInterview);

module.exports = router;
