const express = require('express');
const router = express.Router();
const { students } = require('../data');

router.get('/', (req, res) => {
  return res.json({ students });
});

router.get('/:rollNo', (req, res) => {
  const s = students.find((x) => x.rollNo === req.params.rollNo);
  if (!s) return res.status(404).json({ error: 'Not found' });
  return res.json({ student: s });
});

module.exports = router;
