const express = require('express');
const router = express.Router();

router.get('/overview', (req, res) => {
  return res.json({ totalStudents: 1200, highRisk: 24, avgAbsences: 2.4 });
});

module.exports = router;
