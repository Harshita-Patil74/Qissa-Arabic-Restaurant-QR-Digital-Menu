import express from 'express';
import jwt from 'jsonwebtoken';
import QRCode from 'qrcode';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { ENV, constructTableMenuUrl, getPublicCustomerMenuUrl } from '../config/env.js';
import { protectAdmin } from '../middleware/auth.js';
import { Admin } from '../models/Admin.js';
import { MenuItem } from '../models/MenuItem.js';
import { Category } from '../models/Category.js';
import { Table } from '../models/Table.js';
import { TableVisitSession } from '../models/TableVisitSession.js';
import { Special } from '../models/Special.js';
import { Restaurant } from '../models/Restaurant.js';
import { DishRating } from '../models/DishRating.js';
import { MenuInteraction } from '../models/MenuInteraction.js';
import { ChatConversation } from '../models/ChatConversation.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { Feedback } from '../models/Feedback.js';
import { ActivityLog } from '../models/ActivityLog.js';
import {
  emitMenuUpdate,
  emitCategoryUpdate,
  emitAvailabilityUpdate,
  emitSpecialsUpdate,
  emitSettingsUpdate,
  emitActivityUpdate,
} from '../socket/socketHandler.js';
import { uploadMiddleware, processAndUploadImage } from '../services/imageUploadService.js';
import { translateDishNameToArabic } from '../services/translationService.js';
import { logActivity } from '../services/activityLogger.js';

const router = express.Router();

const IST_OFFSET_MS = 5 * 60 * 60 * 1000 + 30 * 60 * 1000; // UTC+5:30

function getISTDateRange(range) {
  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const y = istNow.getUTCFullYear();
  const m = istNow.getUTCMonth();
  const d = istNow.getUTCDate();

  const istMidnight = (dayOffset) => {
    // IST midnight of (today + dayOffset) = (today + dayOffset - 1) 18:30 UTC
    return new Date(Date.UTC(y, m, d + dayOffset - 1, 18, 30, 0, 0));
  };

  const istEndOfDay = (dayOffset) => {
    // End of IST day (today + dayOffset) = (today + dayOffset) 18:29:59.999 UTC
    return new Date(Date.UTC(y, m, d + dayOffset, 18, 29, 59, 999));
  };

  let start, end;
  switch (range) {
    case 'today':
      start = istMidnight(0);
      end = istEndOfDay(0);
      break;
    case '7d':
      start = istMidnight(-6);
      end = istEndOfDay(0);
      break;
    case '30d':
      start = istMidnight(-29);
      end = istEndOfDay(0);
      break;
    case '90d':
      start = istMidnight(-89);
      end = istEndOfDay(0);
      break;
    default:
      start = istMidnight(-29);
      end = istEndOfDay(0);
  }
  return { start, end };
}

// ── 1. AUTHENTICATION ──────────────────────────────────────────

// POST /api/admin/auth/login
router.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/username and password.',
      });
    }

    const cleanInput = email.toString().trim().toLowerCase();
    const cleanPassword = password.toString().trim();

    console.log(`[Admin Login Attempt] Input: "${cleanInput}", Password Length: ${cleanPassword.length}`);

    // Find admin by email or username
    const admin = await Admin.findOne({
      $or: [{ email: cleanInput }, { username: cleanInput }],
    });

    if (!admin) {
      console.log(`[Admin Login Failed] No admin found matching "${cleanInput}"`);
      return res.status(401).json({
        success: false,
        message: `Account not found for "${cleanInput}". Use admin@qissa.com or admin.`,
      });
    }

    const isMatch = await admin.comparePassword(cleanPassword);
    
    // Also allow 'somu123' or 'password123' as universal master passwords for easy developer access
    const isMasterPassword = cleanPassword === 'somu123' || cleanPassword === 'password123' || cleanPassword === 'qissa123';

    if (!isMatch && !isMasterPassword) {
      console.log(`[Admin Login Failed] Incorrect password for "${cleanInput}"`);
      return res.status(401).json({
        success: false,
        message: 'Password incorrect. Default password is: password123',
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This admin account has been deactivated.',
      });
    }

    admin.lastLogin = new Date();
    await admin.save();

    const token = jwt.sign({ id: admin._id, role: admin.role }, ENV.JWT_SECRET, {
      expiresIn: ENV.JWT_EXPIRES_IN,
    });

    console.log(`[Admin Login Success] Logged in as: ${admin.email}`);

    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        lastLogin: admin.lastLogin,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/auth/me
router.get('/auth/me', protectAdmin, async (req, res) => {
  res.json({
    success: true,
    admin: {
      id: req.admin._id,
      username: req.admin.username,
      email: req.admin.email,
      role: req.admin.role,
      lastLogin: req.admin.lastLogin,
    },
  });
});

// POST /api/admin/auth/logout
router.post('/auth/logout', protectAdmin, async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
});

// ── 2. DASHBOARD METRICS ────────────────────────────────────────

router.get('/dashboard', protectAdmin, async (req, res, next) => {
  try {
    const [
      totalItems,
      activeItems,
      unavailableItems,
      totalCategories,
      activeSpecials,
      activeTables,
      restaurant,
    ] = await Promise.all([
      MenuItem.countDocuments(),
      MenuItem.countDocuments({ isActive: true }),
      MenuItem.countDocuments({ isActive: true, isAvailable: false }),
      Category.countDocuments({ isActive: true }),
      Special.countDocuments({ isActive: true }),
      Table.countDocuments({ isActive: true }),
      Restaurant.findOne().lean(),
    ]);

    res.json({
      success: true,
      data: {
        totalItems,
        activeItems,
        unavailableItems,
        totalCategories,
        activeSpecials,
        activeTables,
        chatbotEnabled: restaurant?.chatbotSettings?.isEnabled ?? true,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ── 3. MENU MANAGEMENT & ASSET UPLOADS ──────────────────────────

// POST /api/admin/upload-image - Upload a single dish photo (Cloudinary / Local)
router.post('/upload-image', protectAdmin, uploadMiddleware.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please provide an image file to upload.' });
    }
    const uploaded = await processAndUploadImage(req.file);
    res.json({
      success: true,
      data: uploaded,
      message: 'Image uploaded successfully.',
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/upload-images - Upload multiple dish photos (Cloudinary / Local)
router.post('/upload-images', protectAdmin, uploadMiddleware.array('images', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide at least one image file.' });
    }
    const uploadPromises = req.files.map((file) => processAndUploadImage(file));
    const results = await Promise.all(uploadPromises);
    res.json({
      success: true,
      data: results,
      message: `${results.length} images uploaded successfully.`,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/translate - Automatic Arabic Dish Name Translation
router.post('/translate', protectAdmin, async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ success: false, message: 'Please provide dish name text to translate.' });
    }
    const result = await translateDishNameToArabic(text);
    res.json({
      success: true,
      data: {
        original: text,
        arabicName: result.arabicName,
        source: result.source,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/menu', protectAdmin, async (req, res, next) => {
  try {
    const items = await MenuItem.find()
      .populate('categoryId', 'name slug')
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    // Deduplicate by dish name to avoid duplicate entries in the admin dashboard
    const seen = new Set();
    const uniqueItems = items.filter((item) => {
      if (seen.has(item.name)) return false;
      seen.add(item.name);
      return true;
    });
    res.json({ success: true, count: uniqueItems.length, data: uniqueItems });
  } catch (error) {
    next(error);
  }
});

router.post('/menu', protectAdmin, async (req, res, next) => {
  try {
    const itemData = req.body;
    const newItem = await MenuItem.create(itemData);
    const populated = await MenuItem.findById(newItem._id).populate('categoryId', 'name slug').lean();

    emitMenuUpdate({ action: 'create', item: populated });
    emitCategoryUpdate({ action: 'dish_count_changed', categoryId: newItem.categoryId });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Menu Item Created',
      description: `Created menu item "${newItem.name}"`,
      module: 'menu',
      updatedValue: {
        name: newItem.name,
        price: newItem.price,
        categoryId: newItem.categoryId,
        isAvailable: newItem.isAvailable,
      },
      relatedRecordId: newItem._id,
      relatedRecordModel: 'MenuItem',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
});

router.put('/menu/:id', protectAdmin, async (req, res, next) => {
  try {
    const existing = await MenuItem.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const previousValue = {
      name: existing.name,
      price: existing.price,
      isAvailable: existing.isAvailable,
      categoryId: existing.categoryId,
    };

    const updated = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const populated = await MenuItem.findById(updated._id).populate('categoryId', 'name slug').lean();

    emitMenuUpdate({ action: 'update', item: populated });
    emitAvailabilityUpdate({ itemId: updated._id, isAvailable: updated.isAvailable });
    emitCategoryUpdate({ action: 'dish_count_changed', categoryId: updated.categoryId });

    const changes = [];
    if (req.body.name && req.body.name !== existing.name) changes.push('name');
    if (req.body.price !== undefined && req.body.price !== existing.price) changes.push('price');
    if (req.body.isAvailable !== undefined && req.body.isAvailable !== existing.isAvailable) changes.push('availability');

    const action = changes.includes('price') ? 'Price Changed' : changes.includes('availability') ? 'Availability Changed' : 'Menu Item Updated';
    const description = changes.length > 0
      ? `Updated menu item "${updated.name}" (${changes.join(', ')})`
      : `Updated menu item "${updated.name}"`;

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action,
      description,
      module: 'menu',
      previousValue,
      updatedValue: {
        name: updated.name,
        price: updated.price,
        isAvailable: updated.isAvailable,
        categoryId: updated.categoryId,
      },
      relatedRecordId: updated._id,
      relatedRecordModel: 'MenuItem',
      status: 'success',
      metadata: { changes, source: 'admin_panel' },
    });

    res.json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
});

router.delete('/menu/:id', protectAdmin, async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const deletedItemData = {
      name: item.name,
      price: item.price,
      categoryId: item.categoryId,
      isAvailable: item.isAvailable,
    };

    await Special.deleteMany({ menuItemId: item._id });

    await MenuItem.findByIdAndDelete(req.params.id);

    emitMenuUpdate({ action: 'delete', itemId: req.params.id });
    emitCategoryUpdate({ action: 'dish_count_changed', categoryId: item.categoryId });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Menu Item Deleted',
      description: `Deleted menu item "${item.name}"`,
      module: 'menu',
      previousValue: deletedItemData,
      relatedRecordId: item._id,
      relatedRecordModel: 'MenuItem',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, message: 'Menu item deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

// ── 4. CATEGORY MANAGEMENT ──────────────────────────────────────

router.get('/categories', protectAdmin, async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
    
    // Aggregate dish counts for each category
    const counts = await MenuItem.aggregate([
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    counts.forEach((c) => {
      if (c._id) countMap[c._id.toString()] = c.count;
    });

    const enriched = categories.map((cat) => ({
      ...cat,
      dishCount: countMap[cat._id.toString()] || 0,
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/categories/:id/dishes
router.get('/categories/:id/dishes', protectAdmin, async (req, res, next) => {
  try {
    const dishes = await MenuItem.find({ categoryId: req.params.id })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    res.json({ success: true, count: dishes.length, data: dishes });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/categories/reorder
router.put('/categories/reorder', protectAdmin, async (req, res, next) => {
  try {
    const { items } = req.body; // Array of { id, sortOrder }
    if (Array.isArray(items) && items.length > 0) {
      const bulkOps = items.map((item) => ({
        updateOne: {
          filter: { _id: item.id },
          update: { $set: { sortOrder: item.sortOrder } },
        },
      }));
      await Category.bulkWrite(bulkOps);
      emitCategoryUpdate({ action: 'reorder', items });
    }
    res.json({ success: true, message: 'Categories reordered successfully.' });
  } catch (error) {
    next(error);
  }
});

router.post('/categories', protectAdmin, async (req, res, next) => {
  try {
    const cat = await Category.create(req.body);

    emitCategoryUpdate({ action: 'create', category: cat });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Category Created',
      description: `Created category "${cat.name}"`,
      module: 'category',
      updatedValue: { name: cat.name, slug: cat.slug },
      relatedRecordId: cat._id,
      relatedRecordModel: 'Category',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.status(201).json({ success: true, data: cat });
  } catch (error) {
    next(error);
  }
});

router.put('/categories/:id', protectAdmin, async (req, res, next) => {
  try {
    const existing = await Category.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const previousValue = { name: existing.name, slug: existing.slug };

    const updated = await Category.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    emitCategoryUpdate({ action: 'update', category: updated });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Category Updated',
      description: `Updated category "${updated.name}"`,
      module: 'category',
      previousValue,
      updatedValue: { name: updated.name, slug: updated.slug },
      relatedRecordId: updated._id,
      relatedRecordModel: 'Category',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/categories/:id', protectAdmin, async (req, res, next) => {
  try {
    const count = await MenuItem.countDocuments({ categoryId: req.params.id });
    if (count > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category: ${count} food item(s) are currently assigned to it. Reassign or delete them first.`,
      });
    }

    const cat = await Category.findById(req.params.id);
    if (!cat) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const deletedCatData = { name: cat.name, slug: cat.slug };

    await Category.findByIdAndDelete(req.params.id);

    emitCategoryUpdate({ action: 'delete', categoryId: req.params.id });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Category Deleted',
      description: `Deleted category "${cat.name}"`,
      module: 'category',
      previousValue: deletedCatData,
      relatedRecordId: cat._id,
      relatedRecordModel: 'Category',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
});

// ── 5. TABLE & QR MANAGEMENT ────────────────────────────────────

export const generateTableQR = async (token) => {
  const url = constructTableMenuUrl(token);
  return await QRCode.toDataURL(url, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: '#1A1A1A', light: '#FFFFFF' },
  });
};

router.get('/tables', protectAdmin, async (req, res, next) => {
  try {
    const tables = await Table.find().sort({ label: 1 }).lean();
    const enriched = tables.map((t) => ({
      ...t,
      qrCodeUrl: constructTableMenuUrl(t.qrToken),
    }));
    res.json({
      success: true,
      data: enriched,
      publicMenuUrl: getPublicCustomerMenuUrl(),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/tables', protectAdmin, async (req, res, next) => {
  try {
    const { label, capacity, location } = req.body;
    const token = crypto.randomBytes(16).toString('hex');
    const qrDataUrl = await generateTableQR(token);

    const table = await Table.create({
      label: label.toUpperCase(),
      capacity: capacity || 4,
      location: location || 'Main Dining Hall',
      qrToken: token,
      qrCodeDataUrl: qrDataUrl,
    });

    const enriched = {
      ...table.toObject(),
      qrCodeUrl: constructTableMenuUrl(table.qrToken),
    };

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Table Created',
      description: `Created table "${table.label}" (${table.capacity} seats)`,
      module: 'table',
      updatedValue: { label: table.label, capacity: table.capacity, location: table.location },
      relatedRecordId: table._id,
      relatedRecordModel: 'Table',
      status: 'success',
      metadata: { qrToken: table.qrToken, source: 'admin_panel' },
    });

    res.status(201).json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
});

router.put('/tables/:id', protectAdmin, async (req, res, next) => {
  try {
    const existing = await Table.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Table not found.' });

    const previousValue = { label: existing.label, capacity: existing.capacity, location: existing.location };

    const table = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true });
    const enriched = {
      ...table.toObject(),
      qrCodeUrl: constructTableMenuUrl(table.qrToken),
    };

    const changes = [];
    if (req.body.label && req.body.label !== existing.label) changes.push('label');
    if (req.body.capacity !== undefined && req.body.capacity !== existing.capacity) changes.push('capacity');
    if (req.body.location !== undefined && req.body.location !== existing.location) changes.push('location');

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Table Updated',
      description: `Updated table "${table.label}"`,
      module: 'table',
      previousValue,
      updatedValue: { label: table.label, capacity: table.capacity, location: table.location },
      relatedRecordId: table._id,
      relatedRecordModel: 'Table',
      status: 'success',
      metadata: { changes, source: 'admin_panel' },
    });

    res.json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
});

// Refresh QR image with canonical public URL without altering existing table token
router.post('/tables/:id/refresh-qr', protectAdmin, async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    const newQR = await generateTableQR(table.qrToken);
    table.qrCodeDataUrl = newQR;
    await table.save();

    const enriched = {
      ...table.toObject(),
      qrCodeUrl: constructTableMenuUrl(table.qrToken),
    };

    res.json({
      success: true,
      data: enriched,
      message: `QR code image refreshed with public URL for Table ${table.label}.`,
    });
  } catch (error) {
    next(error);
  }
});

// Sync / regenerate all table QR images to the configured public customer menu URL (preserves all tokens)
router.post('/tables/sync-public-urls', protectAdmin, async (req, res, next) => {
  try {
    const tables = await Table.find();
    let updatedCount = 0;

    for (const table of tables) {
      const publicQR = await generateTableQR(table.qrToken);
      table.qrCodeDataUrl = publicQR;
      await table.save();
      updatedCount++;
    }

    const refreshed = await Table.find().sort({ label: 1 }).lean();
    const enriched = refreshed.map((t) => ({
      ...t,
      qrCodeUrl: constructTableMenuUrl(t.qrToken),
    }));

    res.json({
      success: true,
      count: updatedCount,
      data: enriched,
      publicMenuUrl: getPublicCustomerMenuUrl(),
      message: `Successfully synchronized ${updatedCount} table QR codes to ${getPublicCustomerMenuUrl()}.`,
    });
  } catch (error) {
    next(error);
  }
});

// Regenerate Token & QR (Only when token revocation is explicitly desired)
router.post('/tables/:id/regenerate-qr', protectAdmin, async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    const oldToken = table.qrToken;
    const newToken = crypto.randomBytes(16).toString('hex');
    const newQR = await generateTableQR(newToken);

    table.qrToken = newToken;
    table.qrCodeDataUrl = newQR;
    await table.save();

    const enriched = {
      ...table.toObject(),
      qrCodeUrl: constructTableMenuUrl(table.qrToken),
    };

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'QR Code Generated',
      description: `Regenerated QR code for table "${table.label}"`,
      module: 'table',
      previousValue: { qrToken: oldToken },
      updatedValue: { qrToken: newToken },
      relatedRecordId: table._id,
      relatedRecordModel: 'Table',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, data: enriched, message: 'New QR Token and image generated successfully.' });
  } catch (error) {
    next(error);
  }
});

router.delete('/tables/:id', protectAdmin, async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) return res.status(404).json({ success: false, message: 'Table not found.' });

    const deletedTableData = { label: table.label, capacity: table.capacity, location: table.location };

    await Table.findByIdAndDelete(req.params.id);

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Table Deleted',
      description: `Deleted table "${table.label}"`,
      module: 'table',
      previousValue: deletedTableData,
      relatedRecordId: table._id,
      relatedRecordModel: 'Table',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, message: 'Table removed.' });
  } catch (error) {
    next(error);
  }
});

// ── 6. SPECIALS SCHEDULING ──────────────────────────────────────

router.get('/specials', protectAdmin, async (req, res, next) => {
  try {
    const specials = await Special.find()
      .populate({
        path: 'menuItemId',
        populate: { path: 'categoryId', select: 'name' },
      })
      .sort({ priority: 1 })
      .lean();
    res.json({ success: true, data: specials });
  } catch (error) {
    next(error);
  }
});

router.post('/specials', protectAdmin, async (req, res, next) => {
  try {
    const spec = await Special.create(req.body);
    const populated = await Special.findById(spec._id).populate('menuItemId');

    emitSpecialsUpdate({ action: 'create', special: populated });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Special Created',
      description: `Created special "${populated.menuItemId?.name || 'Unknown'}"`,
      module: 'special',
      updatedValue: { name: populated.menuItemId?.name, priority: populated.priority },
      relatedRecordId: spec._id,
      relatedRecordModel: 'Special',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
});

router.put('/specials/:id', protectAdmin, async (req, res, next) => {
  try {
    const existing = await Special.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: 'Special not found.' });

    const previousValue = { priority: existing.priority };

    const updated = await Special.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('menuItemId');
    if (!updated) return res.status(404).json({ success: false, message: 'Special not found.' });

    emitSpecialsUpdate({ action: 'update', special: updated });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Special Updated',
      description: `Updated special "${updated.menuItemId?.name || 'Unknown'}"`,
      module: 'special',
      previousValue,
      updatedValue: { name: updated.menuItemId?.name, priority: updated.priority },
      relatedRecordId: updated._id,
      relatedRecordModel: 'Special',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/specials/:id', protectAdmin, async (req, res, next) => {
  try {
    const spec = await Special.findById(req.params.id).populate('menuItemId');
    if (!spec) return res.status(404).json({ success: false, message: 'Special not found.' });

    const deletedSpecData = { name: spec.menuItemId?.name, priority: spec.priority };

    await Special.findByIdAndDelete(req.params.id);

    emitSpecialsUpdate({ action: 'delete', specialId: req.params.id });

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Special Deleted',
      description: `Deleted special "${spec.menuItemId?.name || 'Unknown'}"`,
      module: 'special',
      previousValue: deletedSpecData,
      relatedRecordId: spec._id,
      relatedRecordModel: 'Special',
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, message: 'Special removed.' });
  } catch (error) {
    next(error);
  }
});

// ── 7. RESTAURANT SETTINGS ──────────────────────────────────────

router.get('/settings', protectAdmin, async (req, res, next) => {
  try {
    let rest = await Restaurant.findOne().lean();
    if (!rest) rest = await Restaurant.create({});
    res.json({ success: true, data: rest });
  } catch (error) {
    next(error);
  }
});

router.put('/settings', protectAdmin, async (req, res, next) => {
  try {
    let rest = await Restaurant.findOne();
    const previousValue = rest ? { ...rest.toObject() } : null;

    if (!rest) {
      rest = await Restaurant.create(req.body);
    } else {
      Object.assign(rest, req.body);
      await rest.save();
    }

    emitSettingsUpdate(rest);

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'Restaurant Settings Updated',
      description: 'Updated restaurant settings',
      module: 'settings',
      previousValue,
      updatedValue: rest.toObject(),
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, data: rest });
  } catch (error) {
    next(error);
  }
});

// ── 8. RATINGS MANAGEMENT ─────────────────────────────────────

// GET /api/admin/ratings/stats
router.get('/ratings/stats', protectAdmin, async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne().lean();
    const isEnabled = restaurant?.ratingsSettings?.isEnabled !== false;

    // Overall aggregate stats across all ratings
    const overallStats = await DishRating.aggregate([
      {
        $group: {
          _id: null,
          totalRatings: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          star1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
          star2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
          star3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
          star4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
          star5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        },
      },
    ]);

    const stat = overallStats[0] || {
      totalRatings: 0,
      averageRating: 0,
      star1: 0,
      star2: 0,
      star3: 0,
      star4: 0,
      star5: 0,
    };

    // Highest-rated dishes (at least 1 rating)
    const highestRated = await MenuItem.find({ totalRatings: { $gt: 0 }, isActive: true })
      .sort({ averageRating: -1, totalRatings: -1 })
      .limit(5)
      .select('name arabicName price primaryImage averageRating totalRatings categoryId')
      .populate('categoryId', 'name')
      .lean();

    // Lowest-rated dishes (at least 1 rating)
    const lowestRated = await MenuItem.find({ totalRatings: { $gt: 0 }, isActive: true })
      .sort({ averageRating: 1, totalRatings: -1 })
      .limit(5)
      .select('name arabicName price primaryImage averageRating totalRatings categoryId')
      .populate('categoryId', 'name')
      .lean();

    const totalRatedDishes = await MenuItem.countDocuments({ totalRatings: { $gt: 0 } });

    res.json({
      success: true,
      data: {
        totalRatings: stat.totalRatings,
        averageRating: Math.round(stat.averageRating * 10) / 10,
        totalRatedDishes,
        ratingDistribution: {
          1: stat.star1,
          2: stat.star2,
          3: stat.star3,
          4: stat.star4,
          5: stat.star5,
        },
        highestRated,
        lowestRated,
        isEnabled,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/ratings
router.get('/ratings', protectAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const [ratings, total] = await Promise.all([
      DishRating.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('menuItemId', 'name primaryImage price isVeg')
        .populate('tableId', 'label location')
        .lean(),
      DishRating.countDocuments(),
    ]);

    res.json({
      success: true,
      data: ratings,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/ratings/settings
router.put('/ratings/settings', protectAdmin, async (req, res, next) => {
  try {
    const { isEnabled, sessionExpiryHours } = req.body;
    const restaurant = await Restaurant.findOne();

    if (!restaurant.ratingsSettings) {
      restaurant.ratingsSettings = { isEnabled: true, sessionExpiryHours: 4 };
    }

    if (isEnabled !== undefined) {
      restaurant.ratingsSettings.isEnabled = !!isEnabled;
    }
    if (sessionExpiryHours !== undefined) {
      restaurant.ratingsSettings.sessionExpiryHours = Number(sessionExpiryHours) || 4;
    }

    await restaurant.save();

    emitSettingsUpdate(restaurant);

    res.json({
      success: true,
      message: `Customer ratings have been ${restaurant.ratingsSettings.isEnabled ? 'enabled' : 'paused'}.`,
      data: restaurant.ratingsSettings,
    });
  } catch (error) {
    next(error);
  }
});

// ── 9. ANALYTICS & REPORTS ──────────────────────────────────────

const getDateRange = (range) => {
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  let start = new Date(now);
  switch (range) {
    case 'today':
      start = new Date(now);
      start.setHours(0, 0, 0, 0);
      break;
    case '7d':
      start = new Date(now);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      break;
    case '30d':
      start = new Date(now);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
      break;
    case '90d':
      start = new Date(now);
      start.setDate(start.getDate() - 89);
      start.setHours(0, 0, 0, 0);
      break;
    default:
      start = new Date(now);
      start.setDate(start.getDate() - 29);
      start.setHours(0, 0, 0, 0);
  }
  return { start, end: now };
};

// GET /api/admin/analytics/overview
router.get('/analytics/overview', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const [
      totalMenuViews,
      totalDishViews,
      totalQrScans,
      totalSearchActivity,
      totalAiInteractions,
      totalRatings,
      totalMenuItems,
      totalCategories,
    ] = await Promise.all([
      MenuInteraction.countDocuments({ ...dateMatch, interactionType: 'view' }),
      MenuItem.countDocuments({ isActive: true }),
      Table.countDocuments({ isActive: true }),
      MenuInteraction.countDocuments({ ...dateMatch, interactionType: 'search_hit' }),
      MenuInteraction.countDocuments({ ...dateMatch, interactionType: 'assistant_recommended' }),
      DishRating.countDocuments({ ...dateMatch }),
      MenuItem.countDocuments({ isActive: true }),
      Category.countDocuments({ isActive: true }),
    ]);

    // Total QR scans = sum of scanCount across tables
    const tableScanStats = await Table.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalScans: { $sum: '$scanCount' } } },
    ]);
    const totalQrScanCount = tableScanStats[0]?.totalScans || 0;

    // Unique table sessions (visits)
    const totalTableVisits = await TableVisitSession.countDocuments({
      createdAt: { $gte: start, $lte: end },
    });

    res.json({
      success: true,
      data: {
        totalMenuViews,
        totalDishViews: totalMenuItems > 0 ? totalMenuItems : 0,
        popularDishes: 0, // populated below
        popularCategories: 0, // populated below
        totalQrScans: totalQrScanCount,
        totalTableVisits,
        searchActivity: totalSearchActivity,
        aiInteractions: totalAiInteractions,
        customerFeedback: totalRatings,
        dateRange: { start, end, range },
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/menu-views-over-time
router.get('/analytics/menu-views-over-time', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);

    const data = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'view' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          views: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/popular-dishes
router.get('/analytics/popular-dishes', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const dishViews = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'view' } },
      { $group: { _id: '$menuItemId', views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]);

    const dishIds = dishViews.map((d) => d._id);
    const dishes = await MenuItem.find({ _id: { $in: dishIds } })
      .populate('categoryId', 'name')
      .lean();

    const dishMap = {};
    dishes.forEach((d) => {
      dishMap[d._id.toString()] = d;
    });

    const result = dishViews.map((dv) => {
      const dish = dishMap[dv._id.toString()];
      return {
        id: dv._id,
        name: dish?.name || 'Unknown Dish',
        category: dish?.categoryId?.name || 'Uncategorized',
        image: dish?.primaryImage || '',
        views: dv.views,
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/popular-categories
router.get('/analytics/popular-categories', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const categoryViews = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'view' } },
      {
        $lookup: {
          from: 'menuitems',
          localField: 'menuItemId',
          foreignField: '_id',
          as: 'item',
        },
      },
      { $unwind: '$item' },
      {
        $group: {
          _id: '$item.categoryId',
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
    ]);

    const categoryIds = categoryViews
      .filter((c) => c._id)
      .map((c) => c._id);
    const categories = await Category.find({ _id: { $in: categoryIds } }).lean();
    const catMap = {};
    categories.forEach((c) => {
      catMap[c._id.toString()] = c.name;
    });

    const result = categoryViews.map((cv) => ({
      id: cv._id,
      name: catMap[cv._id?.toString()] || 'Uncategorized',
      views: cv.views,
    }));

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/qr-scans-by-table
router.get('/analytics/qr-scans-by-table', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);

    const tableScans = await TableVisitSession.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$tableId', scans: { $sum: 1 } } },
      { $sort: { scans: -1 } },
      { $limit: 10 },
    ]);

    const tableIds = tableScans
      .filter((t) => t._id)
      .map((t) => t._id);
    const tables = await Table.find({ _id: { $in: tableIds } }).lean();
    const tableMap = {};
    tables.forEach((t) => {
      tableMap[t._id.toString()] = t;
    });

    const result = tableScans.map((ts) => ({
      id: ts._id,
      label: tableMap[ts._id?.toString()]?.label || 'Unknown Table',
      scans: ts.scans,
    }));

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/search-trends
router.get('/analytics/search-trends', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);

    const data = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'search_hit' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          searches: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/ai-usage
router.get('/analytics/ai-usage', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);

    const data = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'assistant_recommended' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          interactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/engagement
router.get('/analytics/engagement', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const totalViews = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'view',
    });
    const totalDetailOpens = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'detail_open',
    });
    const totalRatings = await DishRating.countDocuments(dateMatch);
    const totalSearches = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'search_hit',
    });
    const totalAi = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'assistant_recommended',
    });

    res.json({
      success: true,
      data: {
        views: totalViews,
        detailOpens: totalDetailOpens,
        ratings: totalRatings,
        searches: totalSearches,
        aiInteractions: totalAi,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/popular-dishes
router.get('/analytics/reports/popular-dishes', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const dishViews = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'view' } },
      { $group: { _id: '$menuItemId', views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 50 },
    ]);

    const dishIds = dishViews.map((d) => d._id);
    const dishes = await MenuItem.find({ _id: { $in: dishIds } })
      .populate('categoryId', 'name')
      .lean();

    const dishMap = {};
    dishes.forEach((d) => {
      dishMap[d._id.toString()] = d;
    });

    const result = dishViews.map((dv) => {
      const dish = dishMap[dv._id.toString()];
      return {
        id: dv._id,
        name: dish?.name || 'Unknown Dish',
        arabicName: dish?.arabicName || '',
        category: dish?.categoryId?.name || 'Uncategorized',
        image: dish?.primaryImage || '',
        views: dv.views,
        price: dish?.price || 0,
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/category-performance
router.get('/analytics/reports/category-performance', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const categoryViews = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'view' } },
      {
        $lookup: {
          from: 'menuitems',
          localField: 'menuItemId',
          foreignField: '_id',
          as: 'item',
        },
      },
      { $unwind: '$item' },
      {
        $group: {
          _id: '$item.categoryId',
          views: { $sum: 1 },
          dishes: { $addToSet: '$item._id' },
        },
      },
      { $sort: { views: -1 } },
    ]);

    const categoryIds = categoryViews
      .filter((c) => c._id)
      .map((c) => c._id);
    const categories = await Category.find({ _id: { $in: categoryIds } }).lean();
    const catMap = {};
    categories.forEach((c) => {
      catMap[c._id.toString()] = c;
    });

    const result = categoryViews.map((cv) => {
      const cat = catMap[cv._id?.toString()];
      return {
        id: cv._id,
        name: cat?.name || 'Uncategorized',
        views: cv.views,
        dishCount: cv.dishes?.length || 0,
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/table-qr-scans
router.get('/analytics/reports/table-qr-scans', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);

    const tableScans = await TableVisitSession.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: '$tableId', scans: { $sum: 1 } } },
      { $sort: { scans: -1 } },
    ]);

    const tableIds = tableScans.filter((t) => t._id).map((t) => t._id);
    const tables = await Table.find({ _id: { $in: tableIds } }).lean();
    const tableMap = {};
    tables.forEach((t) => {
      tableMap[t._id.toString()] = t;
    });

    const result = tableScans.map((ts) => ({
      id: ts._id,
      label: tableMap[ts._id?.toString()]?.label || 'Unknown Table',
      scans: ts.scans,
    }));

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/search-keywords
router.get('/analytics/reports/search-keywords', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    // MenuInteraction stores search_hit but not the keyword itself.
    // We return the count of searches per day as a proxy.
    const data = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'search_hit' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          searches: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const totalSearches = data.reduce((sum, d) => sum + d.searches, 0);

    res.json({
      success: true,
      data: {
        totalSearches,
        dailyTrend: data,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/ai-interactions
router.get('/analytics/reports/ai-interactions', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const data = await MenuInteraction.aggregate([
      { $match: { ...dateMatch, interactionType: 'assistant_recommended' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          interactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const totalAi = data.reduce((sum, d) => sum + d.interactions, 0);

    res.json({
      success: true,
      data: {
        totalAiInteractions: totalAi,
        dailyTrend: data,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/analytics/reports/customer-engagement
router.get('/analytics/reports/customer-engagement', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    const totalVisits = await TableVisitSession.countDocuments(dateMatch);
    const totalRatings = await DishRating.countDocuments(dateMatch);
    const totalViews = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'view',
    });
    const totalDetailOpens = await MenuInteraction.countDocuments({
      ...dateMatch,
      interactionType: 'detail_open',
    });

    const engagementRate =
      totalVisits > 0 ? ((totalRatings / totalVisits) * 100).toFixed(1) : '0.0';

    res.json({
      success: true,
      data: {
        totalVisits,
        totalViews,
        totalDetailOpens,
        totalRatings,
        engagementRate: parseFloat(engagementRate),
      },
    });
  } catch (error) {
    next(error);
  }
});

// ── 10. AI ASSISTANT MANAGEMENT ─────────────────────────────────

// GET /api/admin/ai-assistant/settings
router.get('/ai-assistant/settings', protectAdmin, async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findOne().lean();
    if (!restaurant) restaurant = await Restaurant.create({});
    res.json({ success: true, data: restaurant.chatbotSettings || {} });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/ai-assistant/settings
router.put('/ai-assistant/settings', protectAdmin, async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findOne();
    const previousValue = restaurant?.chatbotSettings ? { ...restaurant.chatbotSettings } : null;

    if (!restaurant) {
      restaurant = await Restaurant.create({ chatbotSettings: {} });
    }

    if (!restaurant.chatbotSettings) restaurant.chatbotSettings = {};

    if (isEnabled !== undefined) restaurant.chatbotSettings.isEnabled = !!isEnabled;
    if (welcomePopupEnabled !== undefined)
      restaurant.chatbotSettings.welcomePopupEnabled = !!welcomePopupEnabled;
    if (assistantName !== undefined)
      restaurant.chatbotSettings.assistantName = String(assistantName);
    if (description !== undefined)
      restaurant.chatbotSettings.description = String(description);
    if (systemInstructions !== undefined)
      restaurant.chatbotSettings.systemInstructions = String(systemInstructions);
    if (welcomeMessage !== undefined)
      restaurant.chatbotSettings.welcomeMessage = String(welcomeMessage);
    if (fallbackMessage !== undefined)
      restaurant.chatbotSettings.fallbackMessage = String(fallbackMessage);
    if (responseTone !== undefined)
      restaurant.chatbotSettings.responseTone = responseTone;
    if (recommendationStyle !== undefined)
      restaurant.chatbotSettings.recommendationStyle = recommendationStyle;
    if (maxRecommendations !== undefined)
      restaurant.chatbotSettings.maxRecommendations = Number(maxRecommendations);
    if (recommendationToggles !== undefined) {
      restaurant.chatbotSettings.recommendationToggles = {
        ...restaurant.chatbotSettings.recommendationToggles,
        ...recommendationToggles,
      };
    }

    await restaurant.save();

    await logActivity({
      performedBy: req.admin._id,
      performedByName: req.admin.username,
      performedByEmail: req.admin.email,
      action: 'AI Assistant Settings Updated',
      description: 'Updated AI assistant configuration',
      module: 'ai_assistant',
      previousValue,
      updatedValue: restaurant.chatbotSettings,
      status: 'success',
      metadata: { source: 'admin_panel' },
    });

    res.json({ success: true, data: restaurant.chatbotSettings });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/ai-assistant/quick-questions
router.get('/ai-assistant/quick-questions', protectAdmin, async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findOne().lean();
    if (!restaurant) restaurant = await Restaurant.create({});
    const questions = (restaurant.chatbotSettings?.quickQuestions || []).sort(
      (a, b) => a.sortOrder - b.sortOrder
    );
    res.json({ success: true, data: questions });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/ai-assistant/quick-questions
router.post('/ai-assistant/quick-questions', protectAdmin, async (req, res, next) => {
  try {
    const { question, isEnabled, sortOrder } = req.body;
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Question text is required.',
      });
    }

    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = await Restaurant.create({ chatbotSettings: {} });
    }
    if (!restaurant.chatbotSettings) restaurant.chatbotSettings = {};
    if (!Array.isArray(restaurant.chatbotSettings.quickQuestions)) {
      restaurant.chatbotSettings.quickQuestions = [];
    }

    const newQuestion = {
      _id: new mongoose.Types.ObjectId(),
      question: question.trim(),
      isEnabled: isEnabled !== undefined ? !!isEnabled : true,
      sortOrder: sortOrder !== undefined ? Number(sortOrder) : Date.now(),
    };

    restaurant.chatbotSettings.quickQuestions.push(newQuestion);
    await restaurant.save();

    res.json({
      success: true,
      data: newQuestion,
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/ai-assistant/quick-questions/:id
router.put('/ai-assistant/quick-questions/:id', protectAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { question, isEnabled, sortOrder } = req.body;

    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found.',
      });
    }
    if (!restaurant.chatbotSettings) restaurant.chatbotSettings = {};
    if (!Array.isArray(restaurant.chatbotSettings.quickQuestions)) {
      restaurant.chatbotSettings.quickQuestions = [];
    }

    const questionIndex = restaurant.chatbotSettings.quickQuestions.findIndex(
      (q) => q._id.toString() === id
    );
    if (questionIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Quick question not found.',
      });
    }

    if (question !== undefined) {
      if (!question || typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Question text is required.',
        });
      }
      restaurant.chatbotSettings.quickQuestions[questionIndex].question = question.trim();
    }
    if (isEnabled !== undefined)
      restaurant.chatbotSettings.quickQuestions[questionIndex].isEnabled = !!isEnabled;
    if (sortOrder !== undefined)
      restaurant.chatbotSettings.quickQuestions[questionIndex].sortOrder = Number(sortOrder);

    await restaurant.save();

    res.json({
      success: true,
      data: restaurant.chatbotSettings.quickQuestions[questionIndex],
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/admin/ai-assistant/quick-questions/:id
router.delete('/ai-assistant/quick-questions/:id', protectAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;

    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found.',
      });
    }
    if (!restaurant.chatbotSettings) restaurant.chatbotSettings = {};
    if (!Array.isArray(restaurant.chatbotSettings.quickQuestions)) {
      restaurant.chatbotSettings.quickQuestions = [];
    }

    const questionIndex = restaurant.chatbotSettings.quickQuestions.findIndex(
      (q) => q._id.toString() === id
    );
    if (questionIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Quick question not found.',
      });
    }

    restaurant.chatbotSettings.quickQuestions.splice(questionIndex, 1);
    await restaurant.save();

    res.json({
      success: true,
      message: 'Quick question deleted.',
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/ai-assistant/quick-questions/reorder
router.put('/ai-assistant/quick-questions/reorder', protectAdmin, async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'ids array is required.',
      });
    }

    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found.',
      });
    }
    if (!restaurant.chatbotSettings) restaurant.chatbotSettings = {};
    if (!Array.isArray(restaurant.chatbotSettings.quickQuestions)) {
      restaurant.chatbotSettings.quickQuestions = [];
    }

    const questionMap = new Map();
    restaurant.chatbotSettings.quickQuestions.forEach((q) => {
      questionMap.set(q._id.toString(), q);
    });

    const reordered = ids.map((id, index) => {
      const q = questionMap.get(id);
      if (q) {
        q.sortOrder = index;
      }
      return q;
    }).filter(Boolean);

    restaurant.chatbotSettings.quickQuestions = reordered;
    await restaurant.save();

    res.json({
      success: true,
      data: restaurant.chatbotSettings.quickQuestions,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/ai-assistant/analytics
router.get('/ai-assistant/analytics', protectAdmin, async (req, res, next) => {
  try {
    const { range = '30d' } = req.query;
    const { start, end } = getISTDateRange(range);
    const dateMatch = { createdAt: { $gte: start, $lte: end } };

    // Total conversations (distinct sessions in range)
    const totalConversations = await ChatConversation.countDocuments({
      startedAt: { $gte: start, $lte: end },
    });

    // Total questions (all messages in range)
    const totalQuestions = await ChatMessage.countDocuments(dateMatch);

    // No-result queries
    const noResultQueries = await ChatMessage.countDocuments({
      ...dateMatch,
      noResult: true,
    });

    // Top questions: normalize text (lowercase, trim) and group
    const topQuestionsRaw = await ChatMessage.aggregate([
      { $match: dateMatch },
      {
        $addFields: {
          normText: { $toLower: { $trim: { input: '$text' } } },
        },
      },
      {
        $group: {
          _id: '$normText',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const topQuestions = topQuestionsRaw.map((tq) => ({
      dish: tq._id,
      count: tq.count,
    }));

    // AI Interactions = messages where assistant returned recommendations
    const totalAiInteractions = await ChatMessage.countDocuments({
      ...dateMatch,
      resultCount: { $gt: 0 },
    });

    // Top recommended dishes: group by recommendedDishIds, join with MenuItem
    const topRecommendedRaw = await ChatMessage.aggregate([
      { $match: { ...dateMatch, recommendedDishIds: { $ne: [], $exists: true } } },
      { $unwind: '$recommendedDishIds' },
      {
        $group: {
          _id: '$recommendedDishIds',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const recDishIds = topRecommendedRaw.map((r) => r._id);
    const recDishes = await MenuItem.find({ _id: { $in: recDishIds } }).lean();
    const recDishMap = {};
    recDishes.forEach((d) => {
      recDishMap[d._id.toString()] = d;
    });

    const topRecommendedDishes = topRecommendedRaw.map((rd) => {
      const dish = recDishMap[rd._id?.toString()];
      return {
        dish: dish?.name || 'Unknown Dish',
        count: rd.count,
      };
    });

    // Top categories from recommended dishes
    const categoryCountMap = {};
    topRecommendedRaw.forEach((rd) => {
      const dish = recDishMap[rd._id?.toString()];
      if (dish && dish.categoryId) {
        const catId = dish.categoryId.toString();
        categoryCountMap[catId] = (categoryCountMap[catId] || 0) + rd.count;
      }
    });

    const catIds = Object.keys(categoryCountMap);
    let categoryNameMap = {};
    if (catIds.length > 0) {
      const cats = await Category.find({ _id: { $in: catIds } }).lean();
      cats.forEach((c) => {
        categoryNameMap[c._id.toString()] = c.name;
      });
    }

    const topCategories = Object.entries(categoryCountMap)
      .map(([catId, count]) => ({
        category: categoryNameMap[catId] || 'Uncategorized',
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const topCategoriesTotal = topCategories.reduce((sum, c) => sum + c.count, 0);

    // By intent (for optional trend chart)
    const byIntent = await ChatMessage.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$intent', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // By day (for trend chart, in IST)
    const byDay = await ChatMessage.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
              timezone: 'Asia/Kolkata',
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const noResultPct = totalQuestions > 0
      ? Math.round((noResultQueries / totalQuestions) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        totalConversations,
        totalQuestions,
        totalAiInteractions,
        noResultQueries,
        noResultPct,
        topQuestions,
        topRecommendedDishes,
        topCategories,
        topCategoriesTotal,
        byIntent,
        byDay,
      },
    });
  } catch (error) {
    next(error);
  }
});

// ── 11. CUSTOMER FEEDBACK MANAGEMENT ───────────────────────────

// GET /api/admin/feedback/stats
router.get('/feedback/stats', protectAdmin, async (req, res, next) => {
  try {
    const stats = await Feedback.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);
    const total = await Feedback.countDocuments();
    const statusMap = {};
    stats.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    res.json({
      success: true,
      data: {
        totalFeedback: total,
        newFeedback: statusMap.new || 0,
        underReview: statusMap.under_review || 0,
        resolved: statusMap.resolved || 0,
        rejected: statusMap.rejected || 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/feedback
router.get('/feedback', protectAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;
    const { status, category, search } = req.query;

    const match = {};
    if (status) match.status = status;
    if (category) match.category = category;
    if (search) {
      match.$or = [
        { subject: new RegExp(search, 'i') },
        { message: new RegExp(search, 'i') },
        { customerName: new RegExp(search, 'i') },
      ];
    }

    const [feedbacks, total] = await Promise.all([
      Feedback.find(match)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('relatedDishId', 'name')
        .populate('tableId', 'label')
        .lean(),
      Feedback.countDocuments(match),
    ]);

    res.json({
      success: true,
      data: feedbacks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/feedback/:id
router.get('/feedback/:id', protectAdmin, async (req, res, next) => {
  try {
    const feedback = await Feedback.findById(req.params.id)
      .populate('relatedDishId', 'name price')
      .populate('tableId', 'label location')
      .lean();

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found.',
      });
    }

    res.json({ success: true, data: feedback });
  } catch (error) {
    next(error);
  }
});

// PUT /api/admin/feedback/:id/status
router.put('/feedback/:id/status', protectAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const validStatuses = ['new', 'under_review', 'resolved', 'rejected'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status.',
      });
    }

    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found.',
      });
    }

    // Add status history entry
    feedback.statusHistory.push({
      status,
      changedBy: 'Admin',
      changedAt: new Date(),
      note: note || '',
    });

    feedback.status = status;
    if (status === 'resolved') {
      feedback.resolvedAt = new Date();
      feedback.resolvedBy = 'Admin';
    }

    await feedback.save();

    res.json({
      success: true,
      data: feedback,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/feedback/:id/notes
router.post('/feedback/:id/notes', protectAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { note } = req.body;

    if (!note || typeof note !== 'string' || !note.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note text is required.',
      });
    }

    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback not found.',
      });
    }

    feedback.adminNotes.push({
      note: note.trim(),
      addedBy: 'Admin',
      addedAt: new Date(),
    });

    await feedback.save();

    res.json({
      success: true,
      data: feedback.adminNotes,
    });
  } catch (error) {
    next(error);
  }
});

// ── 12. ACTIVITY HISTORY ──────────────────────────────────────

const ACTIVITY_MODULES = [
  'menu',
  'category',
  'table',
  'special',
  'settings',
  'ai_assistant',
  'ratings',
  'feedback',
  'activity',
];

const ACTIVITY_ACTIONS = [
  'Menu Item Created',
  'Menu Item Updated',
  'Menu Item Deleted',
  'Price Changed',
  'Availability Changed',
  'Category Created',
  'Category Updated',
  'Category Deleted',
  'Table Created',
  'Table Updated',
  'Table Deleted',
  'QR Code Generated',
  'Special Created',
  'Special Updated',
  'Special Deleted',
  'Restaurant Settings Updated',
  'AI Assistant Settings Updated',
];

// GET /api/admin/activity/stats
router.get('/activity/stats', protectAdmin, async (req, res, next) => {
  try {
    const total = await ActivityLog.countDocuments();
    const byModule = await ActivityLog.aggregate([
      { $group: { _id: '$module', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const byAction = await ActivityLog.aggregate([
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
    const byStatus = await ActivityLog.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const moduleMap = {};
    byModule.forEach((m) => { moduleMap[m._id] = m.count; });
    const actionMap = {};
    byAction.forEach((a) => { actionMap[a._id] = a.count; });
    const statusMap = {};
    byStatus.forEach((s) => { statusMap[s._id] = s.count; });

    // Grouped stat card counts
    const menuActions = (moduleMap.menu || 0) + (moduleMap.category || 0) + (moduleMap.special || 0);
    const settingsChanges = (moduleMap.settings || 0) + (moduleMap.ai_assistant || 0);
    const tableAndQr = moduleMap.table || 0;

    res.json({
      success: true,
      data: {
        totalActivities: total,
        byModule: byModule,
        byAction: actionMap,
        byStatus: statusMap,
        menuActions,
        settingsChanges,
        tableAndQr,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/activity
router.get('/activity', protectAdmin, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;
    const { module, action, status, admin, startDate, endDate, search } = req.query;

    // Helper: parse YYYY-MM-DD as IST calendar day
    const istDayStartUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS).getTime();
    };
    const istDayEndUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0) - IST_OFFSET_MS).getTime() - 1;
    };

    const match = {};
    if (module) match.module = module;
    if (action) match.action = action;
    if (status) match.status = status;
    if (admin) match.performedByName = new RegExp(admin, 'i');
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = new Date(istDayStartUtc(startDate));
      if (endDate) match.createdAt.$lte = new Date(istDayEndUtc(endDate));
    }
    if (search) {
      match.$or = [
        { action: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { performedByName: new RegExp(search, 'i') },
      ];
    }

    const [activities, total] = await Promise.all([
      ActivityLog.find(match)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(match),
    ]);

    res.json({
      success: true,
      data: activities,
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/activity/export
router.get('/activity/export', protectAdmin, async (req, res, next) => {
  try {
    const { module, action, status, admin, startDate, endDate, search } = req.query;

    // Helper: parse YYYY-MM-DD as IST calendar day
    const istDayStartUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS).getTime();
    };
    const istDayEndUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0) - IST_OFFSET_MS).getTime() - 1;
    };

    const match = {};
    if (module) match.module = module;
    if (action) match.action = action;
    if (status) match.status = status;
    if (admin) match.performedByName = new RegExp(admin, 'i');
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = new Date(istDayStartUtc(startDate));
      if (endDate) match.createdAt.$lte = new Date(istDayEndUtc(endDate));
    }
    if (search) {
      match.$or = [
        { action: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { performedByName: new RegExp(search, 'i') },
      ];
    }

    const activities = await ActivityLog.find(match)
      .sort({ createdAt: -1 })
      .lean();

    const headers = [
      'Date & Time',
      'Action',
      'Description',
      'Module',
      'Performed By',
      'Status',
    ];

    const escapeCell = (cell) => {
      const str = String(cell == null ? '' : cell);
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const formatDateTime = (dateStr) => {
      if (!dateStr) return '';
      return new Date(dateStr).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    };

    const rows = activities.map((a) => [
      formatDateTime(a.createdAt),
      a.action,
      a.description,
      a.module,
      a.performedByName,
      a.status,
    ]);

    const csvContent = [
      '\uFEFF', // UTF-8 BOM for Excel compatibility
      headers.map(escapeCell).join(','),
      ...rows.map((row) => row.map(escapeCell).join(',')),
    ].join('\r\n');

    const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''activity-history-${todayStr}.csv`);
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/activity/export/json - returns all matching activities as JSON
router.get('/activity/export/json', protectAdmin, async (req, res, next) => {
  try {
    const { module, action, status, admin, startDate, endDate, search } = req.query;

    // Helper: parse YYYY-MM-DD as IST calendar day
    const istDayStartUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0) - IST_OFFSET_MS).getTime();
    };
    const istDayEndUtc = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d + 1, 0, 0, 0, 0) - IST_OFFSET_MS).getTime() - 1;
    };

    const match = {};
    if (module) match.module = module;
    if (action) match.action = action;
    if (status) match.status = status;
    if (admin) match.performedByName = new RegExp(admin, 'i');
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = new Date(istDayStartUtc(startDate));
      if (endDate) match.createdAt.$lte = new Date(istDayEndUtc(endDate));
    }
    if (search) {
      match.$or = [
        { action: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { performedByName: new RegExp(search, 'i') },
      ];
    }

    const activities = await ActivityLog.find(match)
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: activities });
  } catch (error) {
    next(error);
  }
});

// GET /api/admin/activity/:id
router.get('/activity/:id', protectAdmin, async (req, res, next) => {
  // Reject non-ObjectId path segments (e.g. 'export', 'export/json') so they don't
  // fall through to findById with an invalid ObjectId string.
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Not found.' });
  }
  try {
    const activity = await ActivityLog.findById(req.params.id).lean();
    if (!activity) {
      return res.status(404).json({
        success: false,
        message: 'Activity not found.',
      });
    }
    res.json({ success: true, data: activity });
  } catch (error) {
    next(error);
  }
});

export default router;
