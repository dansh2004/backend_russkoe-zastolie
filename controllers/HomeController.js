const Recipe = require('../models/Recipe');

class HomeController {
  // GET / - главная страница
  static async index(req, res) {
    try {
      // Observer Pattern для сбора статистики посещений
      HomeController.recordVisit(req);
      
      // Получаем популярные рецепты (по рейтингу)
      const popularRecipes = await Recipe.find({ isPublished: true })
        .sort({ rating: -1, reviewsCount: -1 })
        .limit(3)
        .populate('author', 'username');
      
      // Получаем новые рецепты
      const newRecipes = await Recipe.find({ isPublished: true })
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('author', 'username');
      
      // Получаем рецепты по категориям
      const categories = Recipe.schema.path('category').enumValues;
      const recipesByCategory = {};
      
      for (const category of categories.slice(0, 3)) {
        recipesByCategory[category] = await Recipe.find({ 
          category, 
          isPublished: true 
        })
        .limit(2)
        .populate('author', 'username');
      }
      
      res.render('home/index', {
        popularRecipes,
        newRecipes,
        recipesByCategory,
        categories
      });
    } catch (error) {
      console.error('Home page error:', error);
      res.render('home/index', {
        popularRecipes: [],
        newRecipes: [],
        recipesByCategory: {},
        categories: []
      });
    }
  }
  
  // Статическая переменная для хранения статистики (в продакшене использовать Redis)
  static visitStats = {
    totalVisits: 0,
    todayVisits: 0,
    lastReset: new Date().toDateString()
  };
  
  // Observer Pattern: метод для записи посещений
  static recordVisit(req) {
    HomeController.visitStats.totalVisits++;
    
    const today = new Date().toDateString();
    if (today !== HomeController.visitStats.lastReset) {
      HomeController.visitStats.todayVisits = 1;
      HomeController.visitStats.lastReset = today;
    } else {
      HomeController.visitStats.todayVisits++;
    }
    
    // Можно добавить логирование или отправку данных в аналитику
    console.log(`Visit recorded. Total: ${HomeController.visitStats.totalVisits}, Today: ${HomeController.visitStats.todayVisits}`);
  }
  
  // GET /about - страница "О проекте"
  static about(req, res) {
    res.render('home/about', {
      visitStats: HomeController.visitStats
    });
  }
}

module.exports = HomeController;