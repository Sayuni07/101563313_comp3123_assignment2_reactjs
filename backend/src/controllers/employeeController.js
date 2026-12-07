const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const { PUBLIC_PREFIX, removeStored } = require('../utils/files');

const ALLOWED = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
// Whitelist body fields so a client can never set `user`, `_id`, `profile_picture`, timestamps, etc.
const pick = (body) => Object.fromEntries(ALLOWED.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// Escape every RegExp metacharacter so user text is matched literally (no ReDoS / regex injection)
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

// Route middleware: checks ownership BEFORE any file is accepted on PUT,
// so a user can never upload/replace a picture for someone else's employee.
exports.requireOwnership = async (req, _res, next) => {
  try {
    req.employee = await getOwned(req.params.eid, req.user);
    next();
  } catch (err) {
    next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const employees = await Employee.find({ user: req.user._id }).sort({ created_at: -1 });
    res.status(200).json({ status: 'success', count: employees.length, employees });
  } catch (err) {
    next(err);
  }
};

// GET /employees/search?department=..&position=..
exports.search = async (req, res, next) => {
  try {
    // Owner filter is ALWAYS applied first -> results can never include other users' employees
    const filter = { user: req.user._id };
    const department = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const position = typeof req.query.position === 'string' ? req.query.position.trim() : '';
    if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
    if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };

    const employees = await Employee.find(filter).sort({ created_at: -1 });
    res.status(200).json({ status: 'success', count: employees.length, employees });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = { ...pick(req.body), user: req.user._id };
    if (req.file) data.profile_picture = PUBLIC_PREFIX + req.file.filename;
    const emp = await Employee.create(data);
    logger.info(`Employee created: ${emp._id} by user ${req.user._id}${req.file ? ' (with picture)' : ''}`);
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
    const existing = req.employee || (await getOwned(req.params.eid, req.user));
    const oldPicture = existing.profile_picture;
    const changes = pick(req.body);
    const removePicture = String(req.body.remove_picture) === 'true';

    if (req.file) changes.profile_picture = PUBLIC_PREFIX + req.file.filename;
    else if (removePicture) changes.profile_picture = null;

    // Ownership also enforced inside the query itself
    const emp = await Employee.findOneAndUpdate(
      { _id: req.params.eid, user: req.user._id },
      { $set: changes },
      { new: true, runValidators: true }
    );
    if (!emp) throw new AppError(404, 'Employee not found');

    // Old file is deleted only after the DB update succeeded
    if (oldPicture && (req.file || removePicture)) await removeStored(oldPicture);

    logger.info(`Employee updated: ${emp._id} by user ${req.user._id}${req.file ? ' (picture replaced)' : ''}`);
    res.status(200).json({ status: 'success', message: 'Employee updated successfully', employee: emp });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const emp = await getOwned(req.query.eid, req.user);
    const result = await Employee.deleteOne({ _id: req.query.eid, user: req.user._id });
    if (result.deletedCount === 0) throw new AppError(404, 'Employee not found');
    await removeStored(emp.profile_picture); // clean up the stored image
    logger.info(`Employee deleted: ${req.query.eid} by user ${req.user._id}`);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};
