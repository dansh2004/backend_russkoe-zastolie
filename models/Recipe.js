const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: [true, 'Название рецепта обязательно'],
    trim: true,
    maxlength: [100, 'Название не может быть длиннее 100 символов']
  },
  description: { 
    type: String, 
    trim: true,
    maxlength: [500, 'Описание не может быть длиннее 500 символов']
  },
  ingredients: [{
    name: { 
      type: String, 
      required: true,
      trim: true 
    },
    quantity: { 
      type: String,
      required: true
    },
    unit: { 
      type: String,
      enum: ['г', 'кг', 'мл', 'л', 'шт', 'ст.л.', 'ч.л.', 'по вкусу', 'щепотка'],
      default: 'г'
    }
  }],
  steps: [{
    type: String,
    required: true,
    trim: true
  }],
  preparationTime: {
    type: Number,
    required: true,
    min: [1, 'Время приготовления должно быть не менее 1 минуты']
  },
  cookingTime: {
    type: Number,
    required: true,
    min: [1, 'Время готовки должно быть не менее 1 минуты']
  },
  difficulty: { 
    type: String, 
    enum: ['легко', 'средне', 'сложно'],
    default: 'средне'
  },
  category: { 
    type: String,
    enum: ['супы', 'горячие блюда', 'закуски', 'салаты', 'выпечка', 'десерты', 'напитки'],
    required: true
  },
  author: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  images: [String],
  rating: { 
    type: Number, 
    default: 0,
    min: 0,
    max: 5 
  },
  reviewsCount: {
    type: Number,
    default: 0
  },
  isPublished: {
    type: Boolean,
    default: true
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Middleware для обновления updatedAt
recipeSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Статический метод для поиска по категории
recipeSchema.statics.findByCategory = function(category) {
  return this.find({ category, isPublished: true })
    .populate('author', 'username')
    .sort({ createdAt: -1 });
};

// Метод экземпляра для расчета общего времени
recipeSchema.methods.getTotalTime = function() {
  return this.preparationTime + this.cookingTime;
};

module.exports = mongoose.model('Recipe', recipeSchema);