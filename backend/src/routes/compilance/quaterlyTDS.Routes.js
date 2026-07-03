import express from 'express';
import {
    createTDSQuarterlyReturn,
    updateTDSQuarterlyReturn,
    getTDSQuarterlyReturnById,
    getAllTDSQuarterlyReturns
} from '../../controllers/compliance/quaterlyTDS.Controller.js';

const quaterlyTDSRouter = express.Router();


quaterlyTDSRouter.post('/tds-quarterly-return', createTDSQuarterlyReturn);
quaterlyTDSRouter.put('/tds-quarterly-return/:id', updateTDSQuarterlyReturn);
quaterlyTDSRouter.get('/tds-quarterly-return/:id', getTDSQuarterlyReturnById);
quaterlyTDSRouter.get('/tds-quarterly-returns', getAllTDSQuarterlyReturns);

export default quaterlyTDSRouter;