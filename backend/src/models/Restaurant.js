import mongoose from 'mongoose';

const RestaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      default: 'Qissa Arabic Restaurant',
      trim: true,
    },
    arabicName: {
      type: String,
      default: 'مطعم قصة العربي',
      trim: true,
    },
    tagline: {
      type: String,
      default: 'Every Dish Tells a Story',
    },
    subtitle: {
      type: String,
      default: 'Authentic Arabic & Middle Eastern Cuisine crafted with love, spices, and age-old culinary tradition.',
    },
    logo: {
      type: String,
      default: '/assets/images/logo.png',
    },
    coverImage: {
      type: String,
      default: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1600&q=80',
    },
    address: {
      type: String,
      default: 'Plot 42, Food Street, Central Avenue (Contact staff for exact address)',
    },
    phone: {
      type: String,
      default: '+91 98765 43210',
    },
    openingHours: {
      type: String,
      default: '12:00 PM – 11:30 PM (All 7 Days)',
    },
    currency: {
      type: String,
      default: '₹',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    socialLinks: {
      instagram: { type: String, default: 'https://instagram.com' },
      facebook: { type: String, default: 'https://facebook.com' },
      whatsapp: { type: String, default: '+919876543210' },
    },
announcement: {
  text: { type: String, default: '🎉 Welcome to Qissa! ...' },
  isActive: { type: Boolean, default: true },
  type: { type: String, enum: ['info', 'special', 'alert'], default: 'special' },
},
announcements: [{
  message: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  displayOrder: { type: Number, default: 0 },
}, { timestamps: true }],
    chatbotSettings: {
      isEnabled: { type: Boolean, default: true },
      welcomePopupEnabled: { type: Boolean, default: true },
      assistantName: { type: String, default: 'Qissa Food Assistant' },
      description: {
        type: String,
        default: 'Your AI dining guide for authentic Arabic cuisine',
      },
      systemInstructions: {
        type: String,
        default: 'You are a helpful food assistant for Qissa Arabic Restaurant. Recommend only real menu items. Never invent dish names, prices, or ingredients. Respect availability and dietary preferences.',
      },
      welcomeMessage: {
        type: String,
        default: 'Marhaba! 👋 Welcome to Qissa. Looking for something specific? Ask me for spicy grills, hearty rice, mezze, or sweet desserts!',
      },
      fallbackMessage: {
        type: String,
        default: 'I could not find exact dishes matching your search. Try picking from the categories below or browse our signature platters!',
      },
      responseTone: {
        type: String,
        enum: ['friendly', 'professional', 'enthusiastic', 'formal'],
        default: 'friendly',
      },
      recommendationStyle: {
        type: String,
        enum: ['image-first', 'text-first', 'balanced'],
        default: 'image-first',
      },
      maxRecommendations: { type: Number, default: 6 },
      recommendationToggles: {
        vegetarian: { type: Boolean, default: true },
        nonVegetarian: { type: Boolean, default: true },
        spicy: { type: Boolean, default: true },
        mild: { type: Boolean, default: true },
        popularDishes: { type: Boolean, default: true },
        todaysSpecials: { type: Boolean, default: true },
        desserts: { type: Boolean, default: true },
        ingredientBased: { type: Boolean, default: true },
      },
      quickChips: [
        {
          type: String,
          default: [
            'Spicy Food',
            'Grilled Food',
            'Light & Fresh',
            'Desserts',
            'Rice Dishes',
            'Shawarma',
            'Under ₹300',
            'Vegetarian',
          ],
        },
      ],
      quickQuestions: [
        {
          question: { type: String, required: true },
          isEnabled: { type: Boolean, default: true },
          sortOrder: { type: Number, default: 0 },
        },
      ],
    },
    ratingsSettings: {
      isEnabled: { type: Boolean, default: true },
      sessionExpiryHours: { type: Number, default: 4 },
    },
  },
  { timestamps: true }
);

export const Restaurant = mongoose.model('Restaurant', RestaurantSchema);
