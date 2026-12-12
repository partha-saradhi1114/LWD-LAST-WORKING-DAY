import mongoose from 'mongoose';

const syncLogSchema = new mongoose.Schema(
  {
    mode: { type: String, required: true },
    processed: { type: Number, default: 0 },
    upserted: { type: Number, default: 0 },
    skippedConsent: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    status: { type: String, default: 'Success' },
    message: { type: String, default: '' },
    errorDetails: [{ job360CandidateId: String, reason: String }],
  },
  { timestamps: true, collection: 'synclogs' }
);

export default mongoose.model('SyncLog', syncLogSchema);
