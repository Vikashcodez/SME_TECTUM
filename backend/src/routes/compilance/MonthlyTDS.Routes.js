import express from 'express';
import {
    createTDSPayment,
    updateTDSPayment,
    getTDSPaymentById,
    getAllTDSPayments
} from '../../controllers/compliance/MonthlyTDS.Controller.js';

const monthlyTDSRouter = express.Router();


monthlyTDSRouter.post('/', createTDSPayment);
monthlyTDSRouter.put('/:id', updateTDSPayment);
monthlyTDSRouter.get('/:id', getTDSPaymentById);
monthlyTDSRouter.get('/', getAllTDSPayments);

export default monthlyTDSRouter;