const express = require('express');
const router = express.Router();
const { exams } = require('../data');

router.get('/', (req, res) => {
  return res.json({ exams });
});

router.get('/upcoming', (req, res) => {
  return res.json({ exams });
});

module.exports = router;
