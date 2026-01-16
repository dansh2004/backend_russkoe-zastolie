const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { 
    type: String, 
    required: [true, 'Имя пользователя обязательно'],
    unique: true,
    trim: true,
    minlength: [3, 'Имя пользователя должно содержать минимум 3 символа'],
    maxlength: [30, 'Имя пользователя не может быть длиннее 30 символов']
  },
  email: { 
    type: String, 
    required: [true, 'Email обязателен'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Пожалуйста, введите корректный email']
  },
  passwordHash: { 
    type: String, 
    required: [true, 'Пароль обязателен'] 
  },
  avatar: { 
    type: String,
    default: '/images/default-avatar.png'
  },
  favoriteRecipes: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Recipe' 
  }],
  role: { 
    type: String, 
    enum: ['user', 'admin'], 
    default: 'user' 
  },
  bio: {
    type: String,
    maxlength: [500, 'Биография не может быть длиннее 500 символов']
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Хэширование пароля перед сохранением
userSchema.pre('save', async function(next) {
  if (!this.isModified('passwordHash')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Метод для проверки пароля
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Виртуальное поле для полного имени
userSchema.virtual('displayName').get(function() {
  return this.username;
});

// Метод для добавления рецепта в избранное
userSchema.methods.addToFavorites = function(recipeId) {
  if (!this.favoriteRecipes.includes(recipeId)) {
    this.favoriteRecipes.push(recipeId);
  }
  return this.save();
};

// Метод для удаления из избранного
userSchema.methods.removeFromFavorites = function(recipeId) {
  this.favoriteRecipes = this.favoriteRecipes.filter(id => 
    id.toString() !== recipeId.toString()
  );
  return this.save();
};

module.exports = mongoose.model('User', userSchema);