import mongoose from 'mongoose';
import { attachUniqueCodeHook } from '../utils/idGenerator.js';

const applicationSchema = new mongoose.Schema(
  {
    applicationCode: { type: String, unique: true, sparse: true, index: true, trim: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'CandidateProfile', required: true },
    stage: {
      type: String,
      enum: ['Applied', 'Screening', 'Technical Interview', 'HR Round', 'Offer', 'Hired', 'Rejected'],
      default: 'Applied',
    },
    source: { type: String, default: 'Job360 Auto-Apply' },
    recruiterNote: { type: String, default: '' },
    timeline: [
      {
        label: String,
        date: String,
      },
    ],
  },
  { timestamps: true, collection: 'applications' }
);

applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

attachUniqueCodeHook(applicationSchema, {
  field: 'applicationCode',
  counterKey: 'application_code',
  prefix: 'LWD-APP',
});

export default mongoose.model('Application', applicationSchema);
