const express = require('express');

const router = express.Router();

router.get('/logreg', (req, res) => {
  res.render('auth', {
    title: 'Вход и регистрация',
    error: null,
    username: ''
  });
});

module.exports = router;
