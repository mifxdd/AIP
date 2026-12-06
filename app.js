const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const routes = require('./routes/index');

const app = express();
const sessionSecret = process.env.SESSION_SECRET || 'gpu-lab-development-secret-change-before-deploy';

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.set('layout', 'layout/page');
app.use(expressLayouts);
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '32kb' }));
app.use(session({
  name: 'gpu.sid',
  secret: sessionSecret,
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
app.use('/', routes);

module.exports = app;
