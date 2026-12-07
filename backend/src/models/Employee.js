const mongoose = require('mongoose');
const User = require('./User');

const employeeSchema = new mongoose.Schema(
  {
    first_name: { type: String, required: true, trim: true, maxlength: 50 },
    last_name: { type: String, required: true, trim: true, maxlength: 50 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format']
    },
    position: { type: String, required: true, trim: true, maxlength: 100 },
    salary: { type: Number, required: true, min: [0.01, 'Salary must be positive'] },
    date_of_joining: { type: Date, required: true },
    department: { type: String, required: true, trim: true, maxlength: 100 },
    // Public path of the stored image (e.g. "/uploads/<random>.png"); the bytes live on disk, not in MongoDB
    profile_picture: { type: String, default: null, maxlength: 200 },
    // Relationship: the user who owns (created) this employee
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee must have an owner'],
      index: true,
      validate: {
        validator: async (id) => !!(await User.exists({ _id: id })),
        message: 'Owner must reference an existing user'
      }
    }
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

// Same owner cannot have two employees with the same email
employeeSchema.index({ user: 1, email: 1 }, { unique: true });

employeeSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Employee', employeeSchema);
