const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const routes = require('./routes/index');

const app = express();

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.set('layout', 'layout/page');
app.use(expressLayouts);
app.locals.siteName = 'Видеокарта';
app.locals.formatPrice = (value) => Number(value).toLocaleString('ru-RU');
app.locals.formatNumber = (value) => Number(value).toLocaleString('ru-RU');
app.use(express.static(path.join(__dirname, 'public')));
app.use('/', routes);

module.exports = app;
