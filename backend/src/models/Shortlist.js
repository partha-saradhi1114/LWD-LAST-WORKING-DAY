import mongoose from 'mongoose';

const shortlistSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'CandidateProfile', required: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser' },
    folderId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShortlistFolder' },
    folderName: { type: String, default: 'General Shortlist', trim: true },
    status: {
      type: String,
      enum: ['Saved', 'Contacted', 'Interviewing', 'Finalist', 'On Hold'],
      default: 'Saved',
    },
    note: { type: String, default: '' },
  },
  { timestamps: true, collection: 'shortlists' }
);

shortlistSchema.index({ companyId: 1, candidateId: 1 }, { unique: true });

export default mongoose.model('Shortlist', shortlistSchema);
