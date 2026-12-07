const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

const ALLOWED = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
// Whitelist body fields so a client can never set `user`, `_id`, timestamps, etc.
const pick = (body) => Object.fromEntries(ALLOWED.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// Loads an employee and enforces ownership based on the authenticated user
async function getOwned(eid, user) {
  const emp = await Employee.findById(eid);
  if (!emp) throw new AppError(404, 'Employee not found');
  if (emp.user.toString() !== user._id.toString()) {
    logger.warn(`Authorization failure: user ${user._id} tried to access employee ${eid} owned by another user`);
    throw new AppError(403, 'Forbidden: this employee belongs to another user');
  }
  return emp;
}

exports.list = async (req, res, next) => {
  try {
    const employees = await Employee.find({ user: req.user._id }).sort({ created_at: -1 });
    res.status(200).json({ status: 'success', count: employees.length, employees });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const emp = await Employee.create({ ...pick(req.body), user: req.user._id });
    logger.info(`Employee created: ${emp._id} by user ${req.user._id}`);
    res.status(201).json({ status: 'success', message: 'Employee created successfully', employee: emp });
  } catch (err) {
    next(err);
  }
};

exports.getOne = async (req, res, next) => {
  try {
    const emp = await getOwned(req.params.eid, req.user);
    res.status(200).json({ status: 'success', employee: emp });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    await getOwned(req.params.eid, req.user);
    // Ownership also enforced inside the query itself
    const emp = await Employee.findOneAndUpdate(
      { _id: req.params.eid, user: req.user._id },
      { $set: pick(req.body) },
      { new: true, runValidators: true }
    );
    if (!emp) throw new AppError(404, 'Employee not found');
    logger.info(`Employee updated: ${emp._id} by user ${req.user._id}`);
    res.status(200).json({ status: 'success', message: 'Employee updated successfully', employee: emp });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await getOwned(req.query.eid, req.user);
    const result = await Employee.deleteOne({ _id: req.query.eid, user: req.user._id });
    if (result.deletedCount === 0) throw new AppError(404, 'Employee not found');
    logger.info(`Employee deleted: ${req.query.eid} by user ${req.user._id}`);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
