const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const MongoStore = require('connect-mongo').default;
const mongoose = require('mongoose');
const createMenu = require('./middlewares/createMenu');
const createUser = require('./middlewares/createUser');
const authRoutes = require('./routes/auth');
const routes = require('./routes/index');

const app = express();
const sessionSecret = process.env.SESSION_SECRET || 'gpu-lab-development-secret-change-before-deploy';
const mongoUrl = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tc2024';
const sessionStore = mongoose.connection.readyState === 1
  ? MongoStore.create({ mongoUrl, collectionName: 'sessions', ttl: 24 * 60 * 60 })
  : undefined;

if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be configured in production.');
}

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.set('layout', 'layout/page');
app.use(expressLayouts);
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '32kb' }));
app.use(session({
  name: 'gpu.sid',
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
}));
app.locals.siteName = 'Видеокарта';
app.locals.formatPrice = (value) => Number(value).toLocaleString('ru-RU');
app.locals.formatNumber = (value) => Number(value).toLocaleString('ru-RU');
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  req.session.counter = (Number(req.session.counter) || 0) + 1;
  res.locals.counter = req.session.counter;
  next();
});
app.use(createMenu);
app.use(createUser);
app.use('/', authRoutes);
app.use('/', routes);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error('Request failed:', error.message);
  const message = process.env.NODE_ENV === 'production'
    ? 'Не удалось обработать запрос. Попробуйте позже.'
    : 'Произошла внутренняя ошибка. Проверьте подключение к базе данных и повторите запрос.';
  return res.status(500).render('error', { title: 'Ошибка сервера', message });
});

module.exports = app;
