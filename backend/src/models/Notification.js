import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    title: { type: String, required: true },
    detail: { type: String, required: true },
    unread: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'notifications' }
);

export default mongoose.model('Notification', notificationSchema);
