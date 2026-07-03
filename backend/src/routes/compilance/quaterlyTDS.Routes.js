import express from 'express';
import {
    createTDSQuarterlyReturn,
    updateTDSQuarterlyReturn,
    getTDSQuarterlyReturnById,
    getAllTDSQuarterlyReturns
} from '../../controllers/compliance/quaterlyTDS.Controller.js';

const quaterlyTDSRouter = express.Router();


quaterlyTDSRouter.post('/', createTDSQuarterlyReturn);
quaterlyTDSRouter.put('/:id', updateTDSQuarterlyReturn);
quaterlyTDSRouter.get('/:id', getTDSQuarterlyReturnById);
quaterlyTDSRouter.get('/', getAllTDSQuarterlyReturns);

export default quaterlyTDSRouter;