import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { attachUniqueCodeHook } from '../utils/idGenerator.js';

const companyUserSchema = new mongoose.Schema(
  {
    memberCode: { type: String, unique: true, sparse: true, index: true, trim: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['Super Admin', 'Company Admin', 'HR Manager', 'Recruiter', 'Hiring Manager'],
      default: 'Recruiter',
    },
    department: { type: String, default: 'Talent Acquisition' },
    allocatedCredits: { type: Number, default: 0, min: 0 },
    allocatedJobPostings: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['Active', 'Invited', 'Disabled'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser', default: null, index: true },
    mustChangePassword: { type: Boolean, default: false },
    otpVerified: { type: Boolean, default: false },
    otpCode: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    resetToken: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    loginCount: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'companyusers' }
);

companyUserSchema.methods.verifyPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

companyUserSchema.statics.hashPassword = function (plain) {
  return bcrypt.hash(plain, 12);
};

attachUniqueCodeHook(companyUserSchema, {
  field: 'memberCode',
  counterKey: 'member_code',
  prefix: 'LWD-USR',
});

export default mongoose.model('CompanyUser', companyUserSchema);
