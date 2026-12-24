const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');

router
  .route('/')
  .get(applicationController.getApplications)
  .post(applicationController.validateApplication, applicationController.createApplication);

router.route('/stats').get(applicationController.getStats);

router
  .route('/:id')
  .get(applicationController.getApplication)
  .put(applicationController.validateApplication, applicationController.updateApplication)
  .delete(applicationController.deleteApplication);

module.exports = router;
