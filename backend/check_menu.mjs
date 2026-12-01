import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { MenuItem } from './src/models/MenuItem.js';
import { Category } from './src/models/Category.js';

dotenv.config();

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const items = await MenuItem.find({isActive: true}).lean();
  const cats = await Category.find({isActive: true}).lean();
  const catMap = new Map(cats.map(c => [c._id.toString(), c]));
  
  console.log('=== MENU ITEMS WITH mealRole ===');
  items.forEach(item => {
    const cat = catMap.get(item.categoryId?.toString());
    console.log(item.name + ' | mealRole: ' + (item.mealRole || 'N/A') + ' | cat: ' + (cat?.name || 'N/A') + ' | catSlug: ' + (cat?.slug || 'N/A') + ' | prep: ' + JSON.stringify(item.preparationMethods) + ' | flavors: ' + JSON.stringify(item.flavours) + ' | isVeg: ' + item.isVeg + ' | price: ' + item.price);
  });
  await mongoose.disconnect();
}
check().catch(console.error);