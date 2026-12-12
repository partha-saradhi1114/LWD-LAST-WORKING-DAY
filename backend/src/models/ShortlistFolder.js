import mongoose from 'mongoose';

const shortlistFolderSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
  },
  { timestamps: true, collection: 'shortlistfolders' }
);

shortlistFolderSchema.index({ companyId: 1, name: 1 }, { unique: true });

export default mongoose.model('ShortlistFolder', shortlistFolderSchema);
