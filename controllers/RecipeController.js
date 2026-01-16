const Recipe = require('../models/Recipe');
const User = require('../models/User');

class RecipeController {
  // Factory Method для создания рецептов
  static createRecipe(data, authorId) {
    return new Recipe({
      ...data,
      author: authorId
    });
  }

  // GET /recipes - все рецепты
  static async index(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = 9;
      const skip = (page - 1) * limit;
      
      const [recipes, total] = await Promise.all([
        Recipe.find({ isPublished: true })
          .populate('author', 'username')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        Recipe.countDocuments({ isPublished: true })
      ]);
      
      const totalPages = Math.ceil(total / limit);
      
      res.render('recipes/index', {
        recipes,
        currentPage: page,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
        nextPage: page + 1,
        prevPage: page - 1
      });
    } catch (error) {
      console.error('Error fetching recipes:', error);
      req.session.error = 'Ошибка при загрузке рецептов';
      res.redirect('/');
    }
  }

  // GET /recipes/new - форма создания рецепта
  static newForm(req, res) {
    if (!req.session.userId) {
      req.session.error = 'Для создания рецепта необходимо авторизоваться';
      return res.redirect('/users/login');
    }
    
    res.render('recipes/new', { 
      categories: Recipe.schema.path('category').enumValues,
      difficulties: Recipe.schema.path('difficulty').enumValues
    });
  }

  // POST /recipes - создание рецепта
  static async create(req, res) {
    try {
      if (!req.session.userId) {
        req.session.error = 'Требуется авторизация';
        return res.redirect('/users/login');
      }
      
      // Валидация данных
      const requiredFields = ['title', 'ingredients', 'steps', 'category'];
      for (const field of requiredFields) {
        if (!req.body[field]) {
          req.session.error = `Поле "${field}" обязательно для заполнения`;
          return res.redirect('/recipes/new');
        }
      }
      
      // Преобразование ingredients из строки в массив объектов
      if (typeof req.body.ingredients === 'string') {
        req.body.ingredients = req.body.ingredients
          .split('\n')
          .filter(line => line.trim())
          .map(line => {
            const [quantity, unit, ...nameParts] = line.trim().split(' ');
            const name = nameParts.join(' ');
            return { name, quantity: quantity || '', unit: unit || 'г' };
          });
      }
      
      // Преобразование steps из строки в массив
      if (typeof req.body.steps === 'string') {
        req.body.steps = req.body.steps
          .split('\n')
          .filter(step => step.trim())
          .map(step => step.trim());
      }
      
      // Использование Factory Method для создания рецепта
      const recipe = RecipeController.createRecipe(req.body, req.session.userId);
      await recipe.save();
      
      req.session.success = 'Рецепт успешно создан!';
      res.redirect(`/recipes/${recipe._id}`);
    } catch (error) {
      console.error('Error creating recipe:', error);
      req.session.error = 'Ошибка при создании рецепта';
      res.redirect('/recipes/new');
    }
  }

  // GET /recipes/:id - просмотр рецепта
  static async show(req, res) {
    try {
      const recipe = await Recipe.findById(req.params.id)
        .populate('author', 'username avatar')
        .populate({
          path: 'reviews',
          populate: { path: 'author', select: 'username avatar' }
        });
      
      if (!recipe || !recipe.isPublished) {
        req.session.error = 'Рецепт не найден';
        return res.redirect('/recipes');
      }
      
      // Проверка, находится ли рецепт в избранном у пользователя
      let isFavorite = false;
      if (req.session.userId) {
        const user = await User.findById(req.session.userId);
        isFavorite = user.favoriteRecipes.some(id => 
          id.toString() === recipe._id.toString()
        );
      }
      
      res.render('recipes/show', { 
        recipe,
        isFavorite,
        totalTime: recipe.getTotalTime()
      });
    } catch (error) {
      console.error('Error fetching recipe:', error);
      req.session.error = 'Ошибка при загрузке рецепта';
      res.redirect('/recipes');
    }
  }

  // GET /recipes/:id/edit - форма редактирования
  static async editForm(req, res) {
    try {
      const recipe = await Recipe.findById(req.params.id);
      
      if (!recipe) {
        req.session.error = 'Рецепт не найден';
        return res.redirect('/recipes');
      }
      
      // Проверка прав доступа
      if (recipe.author.toString() !== req.session.userId) {
        req.session.error = 'У вас нет прав для редактирования этого рецепта';
        return res.redirect(`/recipes/${recipe._id}`);
      }
      
      res.render('recipes/edit', { 
        recipe,
        categories: Recipe.schema.path('category').enumValues,
        difficulties: Recipe.schema.path('difficulty').enumValues
      });
    } catch (error) {
      console.error('Error fetching recipe for edit:', error);
      req.session.error = 'Ошибка при загрузке рецепта';
      res.redirect('/recipes');
    }
  }

  // PUT /recipes/:id - обновление рецепта
  static async update(req, res) {
    try {
      const recipe = await Recipe.findById(req.params.id);
      
      if (!recipe) {
        req.session.error = 'Рецепт не найден';
        return res.redirect('/recipes');
      }
      
      // Проверка прав доступа
      if (recipe.author.toString() !== req.session.userId) {
        req.session.error = 'У вас нет прав для редактирования этого рецепта';
        return res.redirect(`/recipes/${recipe._id}`);
      }
      
      // Обновление полей
      Object.assign(recipe, req.body);
      recipe.updatedAt = Date.now();
      
      // Преобразование ingredients и steps
      if (typeof req.body.ingredients === 'string') {
        recipe.ingredients = req.body.ingredients
          .split('\n')
          .filter(line => line.trim())
          .map(line => {
            const [quantity, unit, ...nameParts] = line.trim().split(' ');
            const name = nameParts.join(' ');
            return { name, quantity: quantity || '', unit: unit || 'г' };
          });
      }
      
      if (typeof req.body.steps === 'string') {
        recipe.steps = req.body.steps
          .split('\n')
          .filter(step => step.trim())
          .map(step => step.trim());
      }
      
      await recipe.save();
      
      req.session.success = 'Рецепт успешно обновлен!';
      res.redirect(`/recipes/${recipe._id}`);
    } catch (error) {
      console.error('Error updating recipe:', error);
      req.session.error = 'Ошибка при обновлении рецепта';
      res.redirect(`/recipes/${req.params.id}/edit`);
    }
  }

  // DELETE /recipes/:id - удаление рецепта
  static async delete(req, res) {
    try {
      const recipe = await Recipe.findById(req.params.id);
      
      if (!recipe) {
        req.session.error = 'Рецепт не найден';
        return res.redirect('/recipes');
      }
      
      // Проверка прав доступа
      if (recipe.author.toString() !== req.session.userId) {
        req.session.error = 'У вас нет прав для удаления этого рецепта';
        return res.redirect(`/recipes/${recipe._id}`);
      }
      
      // Мягкое удаление (изменение флага)
      recipe.isPublished = false;
      await recipe.save();
      
      req.session.success = 'Рецепт успешно удален';
      res.redirect('/recipes');
    } catch (error) {
      console.error('Error deleting recipe:', error);
      req.session.error = 'Ошибка при удалении рецепта';
      res.redirect(`/recipes/${req.params.id}`);
    }
  }

  // Strategy Pattern для поиска
  static async search(req, res) {
    try {
      const { q, category, difficulty, time } = req.query;
      const query = { isPublished: true };
      
      // Поиск по названию
      if (q) {
        query.title = { $regex: q, $options: 'i' };
      }
      
      // Фильтрация по категории
      if (category) {
        query.category = category;
      }
      
      // Фильтрация по сложности
      if (difficulty) {
        query.difficulty = difficulty;
      }
      
      // Фильтрация по времени (менее указанного)
      if (time) {
        query.$or = [
          { preparationTime: { $lte: parseInt(time) } },
          { cookingTime: { $lte: parseInt(time) } }
        ];
      }
      
      const recipes = await Recipe.find(query)
        .populate('author', 'username')
        .sort({ createdAt: -1 });
      
      res.render('recipes/search', {
        recipes,
        searchQuery: q,
        selectedCategory: category,
        selectedDifficulty: difficulty,
        selectedTime: time,
        categories: Recipe.schema.path('category').enumValues,
        difficulties: Recipe.schema.path('difficulty').enumValues
      });
    } catch (error) {
      console.error('Search error:', error);
      req.session.error = 'Ошибка при поиске рецептов';
      res.redirect('/recipes');
    }
  }
}

module.exports = RecipeController;