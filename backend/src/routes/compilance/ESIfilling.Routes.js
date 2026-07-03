import express from 'express';
import {
    createESIFiling,
    updateESIFiling,
    getESIFilingById,
    getAllESIFilings
} from '../../controllers/compliance/ESIfilling.Controller.js';

const ESIfillingRouter = express.Router();

ESIfillingRouter.post('/', createESIFiling);
ESIfillingRouter.put('/:id', updateESIFiling);
ESIfillingRouter.get('/:id', getESIFilingById);
ESIfillingRouter.get('/', getAllESIFilings);

export default ESIfillingRouter;