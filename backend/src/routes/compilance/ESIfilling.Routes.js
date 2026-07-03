import express from 'express';
import {
    createESIFiling,
    updateESIFiling,
    getESIFilingById,
    getAllESIFilings
} from '../../controllers/compliance/ESIfilling.Controller.js';

const ESIfillingRouter = express.Router();

ESIfillingRouter.post('/esi-filing', createESIFiling);
ESIfillingRouter.put('/esi-filing/:id', updateESIFiling);
ESIfillingRouter.get('/esi-filing/:id', getESIFilingById);
ESIfillingRouter.get('/esi-filings', getAllESIFilings);

export default ESIfillingRouter;