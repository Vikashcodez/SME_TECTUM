import express from 'express';
import {
  createQualityEntry,
  updateQualityEntry,
  deleteQualityEntry,
  getAllQualityEntries,
  getQualityEntryById,
  getQualitySummary,
  getQualityTrend,
  bulkCreateQualityEntries
} from '../../controllers/operations/monthlyQuality.Controller.js';

const monthlyQualityRouter = express.Router();


monthlyQualityRouter.post('/', createQualityEntry);
monthlyQualityRouter.post('/bulk', bulkCreateQualityEntries);
monthlyQualityRouter.get('/summary', getQualitySummary);
monthlyQualityRouter.get('/trend', getQualityTrend);
monthlyQualityRouter.get('/', getAllQualityEntries);
monthlyQualityRouter.get('/:quality_entry_id', getQualityEntryById);
monthlyQualityRouter.put('/:quality_entry_id', updateQualityEntry);
monthlyQualityRouter.delete('/:quality_entry_id', deleteQualityEntry);

export default monthlyQualityRouter;