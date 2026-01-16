const User = require('../models/User');
const Recipe = require('../models/Recipe');

class UserController {
  // Singleton для UserService
  static instance = null;
  
  static getInstance() {
    if (!UserController.instance) {
      UserController.instance = new UserController();
    }
    return UserController.instance;
  }
  
  // GET /users/register - форма регистрации
  static registerForm(req, res) {
    if (req.session.userId) {
      return res.redirect('/users/profile');
    }
    res.render('users/register');
  }
  
  // POST /users/register - регистрация
  static async register(req, res) {
    try {
      const { username, email, password, confirmPassword } = req.body;
      
      // Валидация
      if (!username || !email || !password) {
        req.session.error = 'Все поля обязательны для заполнения';
        return res.redirect('/users/register');
      }
      
      if (password !== confirmPassword) {
        req.session.error = 'Пароли не совпадают';
        return res.redirect('/users/register');
      }
      
      if (password.length < 6) {
        req.session.error = 'Пароль должен содержать минимум 6 символов';
        return res.redirect('/users/register');
      }
      
      // Проверка существования пользователя
      const existingUser = await User.findOne({ 
        $or: [{ email }, { username }] 
      });
      
      if (existingUser) {
        req.session.error = 'Пользователь с таким email или именем уже существует';
        return res.redirect('/users/register');
      }
      
      // Создание пользователя
      const user = new User({
        username,
        email,
        passwordHash: password // middleware автоматически хэширует
      });
      
      await user.save();
      
      // Автоматический логин после регистрации
      req.session.userId = user._id;
      req.session.success = 'Регистрация прошла успешно!';
      
      res.redirect('/users/profile');
    } catch (error) {
      console.error('Registration error:', error);
      req.session.error = 'Ошибка при регистрации';
      res.redirect('/users/register');
    }
  }
  
  // GET /users/login - форма входа
  static loginForm(req, res) {
    if (req.session.userId) {
      return res.redirect('/users/profile');
    }
    res.render('users/login');
  }
  
  // POST /users/login - вход
  static async login(req, res) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        req.session.error = 'Все поля обязательны';
        return res.redirect('/users/login');
      }
      
      const user = await User.findOne({ email });
      
      if (!user) {
        req.session.error = 'Неверный email или пароль';
        return res.redirect('/users/login');
      }
      
      const isValidPassword = await user.comparePassword(password);
      
      if (!isValidPassword) {
        req.session.error = 'Неверный email или пароль';
        return res.redirect('/users/login');
      }
      
      // Успешная аутентификация
      req.session.userId = user._id;
      req.session.success = 'Вы успешно вошли в систему!';
      
      res.redirect('/users/profile');
    } catch (error) {
      console.error('Login error:', error);
      req.session.error = 'Ошибка при входе';
      res.redirect('/users/login');
    }
  }
  
  // GET /users/logout - выход
  static logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      res.redirect('/');
    });
  }
  
  // GET /users/profile - профиль пользователя
  static async profile(req, res) {
    try {
      if (!req.session.userId) {
        req.session.error = 'Требуется авторизация';
        return res.redirect('/users/login');
      }
      
      const user = await User.findById(req.session.userId)
        .populate({
          path: 'favoriteRecipes',
          match: { isPublished: true },
          options: { limit: 6 }
        });
      
      const userRecipes = await Recipe.find({ 
        author: req.session.userId,
        isPublished: true 
      })
      .sort({ createdAt: -1 })
      .limit(6);
      
      res.render('users/profile', {
        user,
        recipes: userRecipes
      });
    } catch (error) {
      console.error('Profile error:', error);
      req.session.error = 'Ошибка при загрузке профиля';
      res.redirect('/');
    }
  }
  
  // POST /users/favorites/:id - добавить в избранное
  static async addToFavorites(req, res) {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Требуется авторизация' });
      }
      
      const user = await User.findById(req.session.userId);
      await user.addToFavorites(req.params.id);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Add to favorites error:', error);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  }
  
  // DELETE /users/favorites/:id - удалить из избранного
  static async removeFromFavorites(req, res) {
    try {
      if (!req.session.userId) {
        return res.status(401).json({ error: 'Требуется авторизация' });
      }
      
      const user = await User.findById(req.session.userId);
      await user.removeFromFavorites(req.params.id);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Remove from favorites error:', error);
      res.status(500).json({ error: 'Ошибка сервера' });
    }
  }
}

module.exports = UserController;