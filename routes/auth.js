const express = require('express');

const router = express.Router();

router.get('/logreg', (req, res) => {
  res.render('auth', {
    title: 'Вход и регистрация',
    error: null,
    notice: null,
    username: ''
  });
});

router.post('/logreg', (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim().slice(0, 32) : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!username || !password) {
    return res.status(400).render('auth', {
      title: 'Вход и регистрация',
      error: 'Укажите имя пользователя и пароль.',
      notice: null,
      username
    });
  }

  res.render('auth', {
    title: 'Вход и регистрация',
    error: null,
    notice: `Данные формы для пользователя «${username}» получены сервером.`,
    username
  });
});

module.exports = router;
