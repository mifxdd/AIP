const menuItems = [
  { href: '/', label: 'Обзор' },
  { href: '/catalog', label: 'Каталог' },
  { href: '/compare', label: 'Сравнение' }
];

module.exports = function createMenu(req, res, next) {
  res.locals.nav = menuItems;
  next();
};
