import mongoose from 'mongoose';

const candidateContactSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'CandidateProfile', required: true },
    job360CandidateId: { type: String, required: true },
    unlockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser', required: true },
    creditsCharged: { type: Number, default: 1 },
    channel: { type: String, default: 'Phone & Email' },
    followUpStatus: { type: String, default: 'Unlocked — Pending Outreach' },
    lastNote: { type: String, default: '' },
  },
  { timestamps: true, collection: 'candidatecontacts' }
);

// Enforces duplicate-safe contact unlock per company + candidate
candidateContactSchema.index({ companyId: 1, candidateId: 1 }, { unique: true });

export default mongoose.model('CandidateContact', candidateContactSchema);
