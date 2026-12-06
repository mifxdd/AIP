const express = require('express');
const checkAuth = require('../middlewares/checkAuth');
const { getCards, getCardBySlug } = require('../services/catalog');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const cards = await getCards();
    res.cookie('gpuGreeting', 'Добро пожаловать!', {
      maxAge: 60 * 60 * 1000,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    res.render('index', { title: 'Видеокарты нового поколения', cards: cards.slice(0, 3) });
  } catch (error) {
    next(error);
  }
});

router.get('/catalog', async (req, res, next) => {
  try {
    const brand = ['NVIDIA', 'AMD', 'all'].includes(req.query.brand) ? req.query.brand : 'all';
    const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
    const cards = await getCards({ brand, search });
    res.render('catalog', { title: 'Каталог видеокарт', cards, brand, search });
  } catch (error) {
    next(error);
  }
});

router.get('/cards/:slug', checkAuth, async (req, res, next) => {
  try {
    const card = await getCardBySlug(req.params.slug);
    if (!card) return res.status(404).render('error', { title: 'Видеокарта не найдена', message: 'Такой модели нет в каталоге.' });
    res.render('card', { title: card.name, card });
  } catch (error) {
    next(error);
  }
});

router.get('/compare', checkAuth, async (req, res, next) => {
  try {
    const cards = await getCards();
    res.render('compare', { title: 'Сравнение видеокарт', cards });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
