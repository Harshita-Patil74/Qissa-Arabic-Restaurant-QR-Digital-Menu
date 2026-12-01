import { ActivityLog } from '../models/ActivityLog.js';
import { emitActivityUpdate } from '../socket/socketHandler.js';

/**
 * Log an administrative action to the activity history.
 *
 * @param {Object} params
 * @param {Object} params.performedBy - Admin _id
 * @param {string} params.performedByName - Admin name
 * @param {string} params.performedByEmail - Admin email
 * @param {string} params.action - Short action name (e.g. 'Menu Item Created')
 * @param {string} params.description - Human-readable description
 * @param {string} params.module - Module category
 * @param {Object|null} params.previousValue - Previous state (sanitized)
 * @param {Object|null} params.updatedValue - New state (sanitized)
 * @param {ObjectId|null} params.relatedRecordId - Related document id
 * @param {string|null} params.relatedRecordModel - Related model name
 * @param {'success'|'failed'|'warning'} params.status
 * @param {Object|null} params.metadata - Extra context
 */
export const logActivity = async ({
  performedBy,
  performedByName,
  performedByEmail,
  action,
  description,
  module,
  previousValue = null,
  updatedValue = null,
  relatedRecordId = null,
  relatedRecordModel = null,
  status = 'success',
  metadata = null,
}) => {
  try {
    await ActivityLog.create({
      action,
      description,
      module,
      performedBy,
      performedByName,
      performedByEmail,
      previousValue,
      updatedValue,
      relatedRecordId,
      relatedRecordModel,
      status,
      metadata,
    });

    emitActivityUpdate({ action, module, description, performedByName, status, createdAt: new Date() });
  } catch (error) {
    // Never let activity logging break the primary request
    console.error('[ActivityLog] Failed to record activity:', error.message);
  }
};

export default { logActivity };
