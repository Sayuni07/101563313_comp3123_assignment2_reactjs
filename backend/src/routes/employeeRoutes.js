const router = require('express').Router();
const controller = require('../controllers/employeeController');
const validators = require('../validators/employeeValidators');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// Every employee route requires a valid JWT
router.use(auth);

router.get('/employees', controller.list);
// NOTE: /employees/search MUST be defined before /employees/:eid so "search" is not parsed as an ID
router.get('/employees/search', validators.search, validate, controller.search);
router.post('/employees', upload, validators.create, validate, controller.create);
router.get('/employees/:eid', validators.idParam, validate, controller.getOne);
// ID check + ownership check happen before multer accepts any file
router.put(
  '/employees/:eid',
  validators.idParam, validate,
  controller.requireOwnership,
  upload,
  validators.update, validate,
  controller.update
);
router.delete('/employees', validators.idQuery, validate, controller.remove);

module.exports = router;
