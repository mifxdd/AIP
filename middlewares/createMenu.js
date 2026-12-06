const menuItems = [
  { href: '/', label: 'Обзор' },
  { href: '/catalog', label: 'Каталог' },
  { href: '/compare', label: 'Сравнение' },
  { href: '/logreg', label: 'Войти' }
];

module.exports = function createMenu(req, res, next) {
  res.locals.nav = menuItems;
  next();
};
