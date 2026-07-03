import express from 'express';
import {
    createPFFiling,
    updatePFFiling,
    getPFFilingById,
    getAllPFFilings
} from '../../controllers/compliance/PFfilling.Controller.js';

const PFfillingRouter = express.Router();


PFfillingRouter.post('/', createPFFiling);
PFfillingRouter.put('/:id', updatePFFiling);
PFfillingRouter.get('/:id', getPFFilingById);
PFfillingRouter.get('/', getAllPFFilings);

export default PFfillingRouter;