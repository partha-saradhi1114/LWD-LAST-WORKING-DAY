import mongoose from 'mongoose';
import { attachUniqueCodeHook } from '../utils/idGenerator.js';

const companySchema = new mongoose.Schema(
  {
    companyCode: { type: String, unique: true, sparse: true, index: true, trim: true },
    name: { type: String, required: true, trim: true },
    shortCode: { type: String, default: 'AC', trim: true },
    industry: { type: String, default: 'Technology' },
    size: { type: String, default: '50 - 250 Employees' },
    website: { type: String, default: '' },
    location: { type: String, default: '' },
    description: { type: String, default: '' },
    logoUrl: { type: String, default: '' },
    logoPublicId: { type: String, default: '' },
    panNumber: { type: String, default: '', uppercase: true, trim: true },
    gstNumber: { type: String, default: '', uppercase: true, trim: true },
    panDocumentUrl: { type: String, default: '' },
    gstDocumentUrl: { type: String, default: '' },
    verificationDocumentUrl: { type: String, default: '' },
    verificationDocumentPublicId: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['Pending', 'Verified Employer', 'Suspended'],
      default: 'Pending',
    },
  },
  { timestamps: true, collection: 'companies' }
);

attachUniqueCodeHook(companySchema, {
  field: 'companyCode',
  counterKey: 'company_code',
  prefix: 'LWD-CMP',
});

export default mongoose.model('Company', companySchema);
