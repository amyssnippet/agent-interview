const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submissionController');

// In a real app, protect these routes with authMiddleware
// router.use(require('../middleware/authMiddleware'));

router.get('/', submissionController.getSubmissions);
router.post('/', submissionController.createSubmission);

module.exports = router;
