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
monthlyQualityRouter.put('/:quality_entry_id', updateQualityEntry);
monthlyQualityRouter.delete('/:quality_entry_id', deleteQualityEntry);
monthlyQualityRouter.get('/', getAllQualityEntries);
monthlyQualityRouter.get('/:quality_entry_id', getQualityEntryById);
monthlyQualityRouter.get('/summary', getQualitySummary);
monthlyQualityRouter.get('/trend', getQualityTrend);

export default monthlyQualityRouter;