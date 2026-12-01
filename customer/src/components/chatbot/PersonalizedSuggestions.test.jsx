import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import PersonalizedSuggestions from '../../customer/src/components/chatbot/PersonalizedSuggestions.jsx';

// Mock image helper
jest.mock('../../customer/src/utils/imageHelper', () => ({
  resolveDishImage: jest.fn((img) => img || 'https://example.com/default.jpg'),
  handleImageError: jest.fn(),
  DEFAULT_DISH_IMAGE: 'https://example.com/default.jpg',
}));

const mockDishes = [
  {
    _id: '1',
    name: 'Chicken Al Faham',
    arabicName: 'دجاج الفحم',
    description: 'Charcoal grilled chicken',
    price: 300,
    isVeg: false,
    isAvailable: true,
    categoryName: 'On the Grills',
    categoryId: 'cat-grills',
    primaryImage: 'https://example.com/chicken.jpg',
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
  },
  {
    _id: '2',
    name: 'Paneer Tikka',
    arabicName: 'پنیر تکہ',
    description: 'Grilled cottage cheese',
    price: 280,
    isVeg: true,
    isAvailable: true,
    categoryName: 'On the Grills',
    categoryId: 'cat-grills',
    primaryImage: 'https://example.com/paneer.jpg',
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
  },
  {
    _id: '3',
    name: 'Vegetable Kebab',
    arabicName: 'سبزی کباب',
    description: 'Mixed vegetable kebab',
    price: 250,
    isVeg: true,
    isAvailable: true,
    categoryName: 'On the Grills',
    categoryId: 'cat-grills',
    primaryImage: 'https://example.com/veg-kebab.jpg',
    flavours: ['spicy'],
    preparationMethods: ['grilled'],
  },
  {
    _id: '4',
    name: 'Mutton Kebab',
    arabicName: 'مٹن کباب',
    description: 'Grilled mutton',
    price: 350,
    isVeg: false,
    isAvailable: true,
    categoryName: 'On the Grills',
    categoryId: 'cat-grills',
    primaryImage: 'https://example.com/mutton.jpg',
    flavours: ['spicy', 'smoky'],
    preparationMethods: ['grilled'],
  },
  {
    _id: '5',
    name: 'Veg Fried Rice',
    arabicName: 'سبزی فرائیڈ رائس',
    description: 'Vegetable fried rice',
    price: 200,
    isVeg: true,
    isAvailable: true,
    categoryName: 'Rice Pot',
    categoryId: 'cat-rice',
    primaryImage: 'https://example.com/veg-rice.jpg',
    flavours: ['mild'],
    preparationMethods: ['fried'],
  },
];

const defaultProps = {
  allDishes: mockDishes,
  shortlistedIds: [],
  skippedIds: [],
  preferences: {},
  onShortlist: jest.fn(),
  onSkip: jest.fn(),
  onViewDetails: jest.fn(),
};

describe('PersonalizedSuggestions - Vegetarian Filter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('For You section shows only vegetarian dishes when foodType is veg', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'veg', maxPrice: 350 }}
      />
    );

    const forYouSection = screen.getByText('For You').closest('div');
    const dishNames = forYouSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Paneer Tikka');
    expect(displayedNames).toContain('Vegetable Kebab');
    expect(displayedNames).toContain('Veg Fried Rice');
    expect(displayedNames).not.toContain('Chicken Al Faham');
    expect(displayedNames).not.toContain('Mutton Kebab');
  });

  test('Discover Something New section shows only vegetarian dishes when foodType is veg', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'veg' }}
      />
    );

    const discoverSection = screen.getByText('Discover Something New').closest('div');
    const dishNames = discoverSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Paneer Tikka');
    expect(displayedNames).toContain('Vegetable Kebab');
    expect(displayedNames).toContain('Veg Fried Rice');
    expect(displayedNames).not.toContain('Chicken Al Faham');
    expect(displayedNames).not.toContain('Mutton Kebab');
  });

  test('Similar to Your Favorites section shows only vegetarian dishes when foodType is veg', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'veg' }}
        shortlistedIds={['2']} // Paneer Tikka shortlisted
      />
    );

    const similarSection = screen.getByText('Similar to Your Favorites').closest('div');
    const dishNames = similarSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Vegetable Kebab');
    expect(displayedNames).not.toContain('Chicken Al Faham');
    expect(displayedNames).not.toContain('Mutton Kebab');
  });

  test('Budget-Friendly Picks section shows only vegetarian dishes when foodType is veg', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'veg', maxPrice: 300 }}
      />
    );

    const budgetSection = screen.getByText('Budget-Friendly Picks').closest('div');
    const dishNames = budgetSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Paneer Tikka');
    expect(displayedNames).toContain('Vegetable Kebab');
    expect(displayedNames).toContain('Veg Fried Rice');
    expect(displayedNames).not.toContain('Chicken Al Faham');
    expect(displayedNames).not.toContain('Mutton Kebab');
  });

  test('Based on Your Taste section shows only vegetarian dishes when foodType is veg', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'veg', flavours: ['spicy'], preparationMethods: ['grilled'] }}
      />
    );

    const tasteSection = screen.getByText('Based on Your Taste').closest('div');
    const dishNames = tasteSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Paneer Tikka');
    expect(displayedNames).toContain('Vegetable Kebab');
    expect(displayedNames).not.toContain('Chicken Al Faham');
    expect(displayedNames).not.toContain('Mutton Kebab');
  });

  test('Non-veg filter shows only non-veg dishes', () => {
    render(
      <PersonalizedSuggestions
        {...defaultProps}
        preferences={{ foodType: 'nonVeg' }}
      />
    );

    const forYouSection = screen.getByText('For You').closest('div');
    const dishNames = forYouSection.querySelectorAll('h5');
    const displayedNames = Array.from(dishNames).map(h5 => h5.textContent);

    expect(displayedNames).toContain('Chicken Al Faham');
    expect(displayedNames).toContain('Mutton Kebab');
    expect(displayedNames).not.toContain('Paneer Tikka');
    expect(displayedNames).not.toContain('Vegetable Kebab');
    expect(displayedNames).not.toContain('Veg Fried Rice');
  });
});