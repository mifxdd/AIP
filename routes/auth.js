const express = require('express');
const User = require('../models/User');

const router = express.Router();
const localOrigin = 'http://gpu-lab.local';

function safeRedirectPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/';
  try {
    const target = new URL(value, localOrigin);
    if (target.origin !== localOrigin || target.pathname === '/logreg' || target.pathname === '/logout') return '/';
    return `${target.pathname}${target.search}${target.hash}`;
  } catch (_error) {
    return '/';
  }
}

function renderAuth(res, { status = 200, error = null, notice = null, username = '', next = '/' } = {}) {
  return res.status(status).render('auth', {
    title: 'Вход и регистрация',
    error,
    notice,
    username,
    next: safeRedirectPath(next)
  });
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => error ? reject(error) : resolve());
  });
}

router.get('/logreg', (req, res) => renderAuth(res, { next: req.query.next }));

router.post('/logreg', async (req, res, next) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const nextPath = safeRedirectPath(req.body.next);

  if (!/^[\p{L}0-9_-]{3,32}$/u.test(username)) {
    return renderAuth(res, { status: 400, error: 'Имя должно содержать 3–32 буквы, цифры, дефис или подчёркивание.', username, next: nextPath });
  }
  if (password.length < 8 || password.length > 128) {
    return renderAuth(res, { status: 400, error: 'Пароль должен содержать от 8 до 128 символов.', username, next: nextPath });
  }

  try {
    let user = await User.findOne({ username }).select('+salt +hashedPassword');
    if (!user) {
      user = new User({ username });
      await user.setPassword(password);
      await user.save();
    } else if (!(await user.checkPassword(password))) {
      return renderAuth(res, { status: 401, error: 'Неверное имя пользователя или пароль.', username, next: nextPath });
    }

    await regenerateSession(req);
    req.session.userId = user._id.toString();
    req.session.counter = 0;
    await saveSession(req);
    return res.redirect(nextPath);
  } catch (error) {
    if (error.code === 11000) {
      return renderAuth(res, { status: 409, error: 'Это имя пользователя уже занято. Попробуйте войти.', username, next: nextPath });
    }
    if (error.name === 'ValidationError') {
      return renderAuth(res, { status: 400, error: 'Проверьте имя пользователя и пароль.', username, next: nextPath });
    }
    if (error.name === 'MongoServerSelectionError' || error.name === 'MongooseError') {
      return renderAuth(res, { status: 503, error: 'База данных временно недоступна. Попробуйте позже.', username, next: nextPath });
    }
    return next(error);
  }
});

router.post('/logout', (req, res, next) => {
  if (!req.session) return res.redirect('/');
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('gpu.sid', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    return res.redirect('/');
  });
});

module.exports = router;
