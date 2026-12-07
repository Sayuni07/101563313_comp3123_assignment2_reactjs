const router = require('express').Router();
const controller = require('../controllers/userController');
const validators = require('../validators/userValidators');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/signup', authLimiter, validators.signup, validate, controller.signup);
router.post('/login', authLimiter, validators.login, validate, controller.login);

module.exports = router;
