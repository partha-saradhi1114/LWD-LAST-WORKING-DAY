import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
    planId: { type: String, enum: ['starter', 'growth', 'enterprise'], default: 'growth' },
    planName: { type: String, default: 'Growth Pro' },
    creditsBalance: { type: Number, default: 250, min: 0 },
    status: { type: String, enum: ['Active', 'Past Due', 'Cancelled'], default: 'Active' },
    renewsAt: { type: Date },
  },
  { timestamps: true, collection: 'subscriptions' }
);

export default mongoose.model('Subscription', subscriptionSchema);
