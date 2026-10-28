import { Router } from 'express';
import * as Account from './AgencyPayoutAccount.Controller.js';

// Mounted at /api/agency/payout-accounts (see Agency.Routes.js)
const router = Router();

router.get('/', Account.list);
router.post('/', Account.add);                         // { kind: 'bank'|'card', label, last4, holder, expMonth?, expYear? }
router.patch('/:id/default', Account.makeDefault);
router.delete('/:id', Account.remove);

export default router;
