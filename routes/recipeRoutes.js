const express = require('express');
const router = express.Router();
const RecipeController = require('../controllers/RecipeController');

// Маршруты для рецептов
router.get('/', RecipeController.index); // Все рецепты
router.get('/new', RecipeController.newForm); // Форма создания
router.post('/', RecipeController.create); // Создание рецепта
router.get('/search', RecipeController.search); // Поиск рецептов
router.get('/:id', RecipeController.show); // Просмотр рецепта
router.get('/:id/edit', RecipeController.editForm); // Форма редактирования
router.put('/:id', RecipeController.update); // Обновление рецепта
router.delete('/:id', RecipeController.delete); // Удаление рецепта

module.exports = router;