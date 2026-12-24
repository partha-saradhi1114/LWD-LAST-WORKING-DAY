import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true, maxlength: 8000 },
    intent: { type: String, default: 'general' },
    mode: { type: String, default: 'local' },
    actions: { type: [mongoose.Schema.Types.Mixed], default: [] },
    citations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    quickReplies: { type: [mongoose.Schema.Types.Mixed], default: [] },
    totalMatches: { type: Number, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatSessionSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser', required: true, index: true },
    title: { type: String, default: 'LWD TalentMate', trim: true, maxlength: 120 },
    lastRoute: { type: String, default: '/candidates' },
    activeFilters: { type: mongoose.Schema.Types.Mixed, default: {} },
    pendingQuestion: { type: String, enum: ['role', 'location', null], default: null },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true, collection: 'chatsessions' }
);

chatSessionSchema.index({ companyId: 1, userId: 1, updatedAt: -1 });

export default mongoose.model('ChatSession', chatSessionSchema);
