const express = require('express');
const router = express.Router();
const { payments } = require('../data');

router.get('/', (req, res) => {
  return res.json({ payments });
});

module.exports = router;
