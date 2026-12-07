const { body } = require('express-validator');

exports.signup = [
  body('username')
    .isString().withMessage('Username must be a string').bail()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
    .matches(/^[A-Za-z0-9_.-]+$/).withMessage('Username may only contain letters, numbers, _ . -'),
  body('email')
    .isString().withMessage('Email must be a string').bail()
    .trim()
    .isLength({ max: 100 }).withMessage('Email must be at most 100 characters')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .isString().withMessage('Password must be a string').bail()
    .isLength({ min: 8, max: 64 }).withMessage('Password must be 8-64 characters')
    .matches(/[a-z]/).withMessage('Password needs a lowercase letter')
    .matches(/[A-Z]/).withMessage('Password needs an uppercase letter')
    .matches(/[0-9]/).withMessage('Password needs a number')
    .matches(/[^A-Za-z0-9]/).withMessage('Password needs a special character')
];

exports.login = [
  body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required'),
  body('username').optional().isString().withMessage('Username must be a string').trim(),
  body('email').optional().isString().withMessage('Email must be a string').trim(),
  body().custom((_v, { req }) => {
    if (!req.body.username && !req.body.email) throw new Error('Username or email is required');
    return true;
  })
];
