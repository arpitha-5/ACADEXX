const express = require('express');
const router = express.Router();
const { rooms } = require('../data');

router.get('/', (req, res) => {
  return res.json({ rooms });
});

router.post('/', (req, res) => {
  const r = req.body;
  r._id = 'r' + (rooms.length + 1);
  rooms.unshift(r);
  return res.status(201).json({ room: r });
});

module.exports = router;
