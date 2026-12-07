const { body, param, query } = require('express-validator');

const str = (field, max) =>
  body(field)
    .isString().withMessage(`${field} must be a string`).bail()
    .trim()
    .notEmpty().withMessage(`${field} is required`)
    .isLength({ max }).withMessage(`${field} must be at most ${max} characters`);

const fields = (optional) => {
  const wrap = (chain) => (optional ? chain.optional() : chain);
  return [
    wrap(str('first_name', 50)),
    wrap(str('last_name', 50)),
    wrap(str('position', 100)),
    wrap(str('department', 100)),
    wrap(
      body('email')
        .isString().withMessage('email must be a string').bail()
        .trim()
        .isLength({ max: 100 }).withMessage('email must be at most 100 characters')
        .isEmail().withMessage('Invalid email format')
        .normalizeEmail()
    ),
    wrap(
      body('salary')
        .isFloat({ gt: 0, max: 1e9 }).withMessage('salary must be a positive number')
        .toFloat()
    ),
    wrap(
      body('date_of_joining')
        .isISO8601({ strict: true }).withMessage('date_of_joining must be a valid date (YYYY-MM-DD)')
    )
  ];
};

exports.create = fields(false);

exports.update = [
  ...fields(true),
  body().custom((_v, { req }) => {
    const allowed = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
    if (!allowed.some((k) => req.body && req.body[k] !== undefined)) {
      throw new Error('At least one updatable field is required');
    }
    return true;
  })
];

exports.idParam = [param('eid').isMongoId().withMessage('Invalid employee ID')];
exports.idQuery = [query('eid').isMongoId().withMessage('Invalid or missing employee ID (eid)')];
