import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser' },
    type: { type: String, enum: ['Credit', 'Debit'], required: true },
    credits: { type: Number, required: true },
    description: { type: String, required: true },
    amountDisplay: { type: String, default: 'Included in Plan' },
    idempotencyKey: { type: String, unique: true, sparse: true },
    status: { type: String, default: 'Completed' },
  },
  { timestamps: true, collection: 'transactions' }
);

export default mongoose.model('Transaction', transactionSchema);
