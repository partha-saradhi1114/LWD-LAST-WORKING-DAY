import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser' },
    title: { type: String, required: true, trim: true },
    department: { type: String, default: 'Engineering' },
    location: { type: String, required: true },
    workMode: { type: String, enum: ['Fulltime', 'Hybrid', 'Remote', 'Onsite'], default: 'Hybrid' },
    employmentType: { type: String, enum: ['Full-time', 'Contract', 'Internship'], default: 'Full-time' },
    experience: { type: String, default: '2 - 5 Years' },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 10 },
    noticePeriod: { type: String, default: 'Up to 30 Days' },
    negotiation: { type: String, default: 'Negotiable' },
    salaryRange: { type: String, default: 'Competitive' },
    skills: [{ type: String }],
    description: { type: String, required: true },
    applyUrl: { type: String, default: '', trim: true },
    status: { type: String, enum: ['Active', 'Paused', 'Archived'], default: 'Active', index: true },
    viewsCount: { type: Number, default: 0 },
    job360JobId: { type: String, default: null, index: true },
    syncStatus: { type: String, enum: ['Local', 'Synced', 'Sync Error'], default: 'Local' },
  },
  { timestamps: true, collection: 'jobs' }
);

export default mongoose.model('Job', jobSchema);
