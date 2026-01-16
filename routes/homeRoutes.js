const express = require('express');
const router = express.Router();
const HomeController = require('../controllers/HomeController');

// Главная страница
router.get('/', HomeController.index);

// Страница "О проекте"
router.get('/about', HomeController.about);

module.exports = router;