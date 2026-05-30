// routes/monthlyDeliveryRoutes.js
import express from 'express';
import {
  createDeliveryEntry,
  updateDeliveryEntry,
  deleteDeliveryEntry,
  getAllDeliveryEntries,
  getDeliveryEntryById,
  getDeliverySummary
} from '../../controllers/operations/monthlyDelevery.Controller.js';

const monthlyDeliveryRouter = express.Router();


monthlyDeliveryRouter.post('/', createDeliveryEntry);
monthlyDeliveryRouter.put('/:delivery_entry_id', updateDeliveryEntry);
monthlyDeliveryRouter.delete('/:delivery_entry_id', deleteDeliveryEntry);
monthlyDeliveryRouter.get('/', getAllDeliveryEntries);
monthlyDeliveryRouter.get('/summary', getDeliverySummary);
monthlyDeliveryRouter.get('/:delivery_entry_id', getDeliveryEntryById);

export default monthlyDeliveryRouter;