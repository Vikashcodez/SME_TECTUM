import express from 'express';
import {
    createTDSPayment,
    updateTDSPayment,
    getTDSPaymentById,
    getAllTDSPayments
} from '../../controllers/compliance/MonthlyTDS.Controller.js';

const monthlyTDSRouter = express.Router();


monthlyTDSRouter.post('/tds-payment', createTDSPayment);
monthlyTDSRouter.put('/tds-payment/:id', updateTDSPayment);
monthlyTDSRouter.get('/tds-payment/:id', getTDSPaymentById);
monthlyTDSRouter.get('/tds-payments', getAllTDSPayments);

export default monthlyTDSRouter;