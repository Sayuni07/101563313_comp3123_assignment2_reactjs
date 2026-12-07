const router = require('express').Router();
const controller = require('../controllers/employeeController');
const validators = require('../validators/employeeValidators');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');

// Every employee route requires a valid JWT
router.use(auth);

router.get('/employees', controller.list);
router.post('/employees', validators.create, validate, controller.create);
router.get('/employees/:eid', validators.idParam, validate, controller.getOne);
router.put('/employees/:eid', validators.idParam, validators.update, validate, controller.update);
router.delete('/employees', validators.idQuery, validate, controller.remove);

module.exports = router;
