import mongoose from 'mongoose';

const candidateProfileSchema = new mongoose.Schema(
  {
    job360CandidateId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    isPreviewData: { type: Boolean, default: false },
    name: { type: String, required: true, trim: true },
    initials: { type: String, default: 'CN' },
    avatarColor: { type: String, default: '#7c3aed' },
    profileImage: { type: String, default: '' },
    designation: { type: String, required: true, trim: true },
    experienceYears: { type: Number, default: 0, index: true },
    currentCompany: { type: String, default: '' },
    location: { type: String, default: '', index: true },
    preferredLocations: [{ type: String }],
    department: { type: String, default: '' },
    jobRole: { type: String, default: '' },
    industry: { type: String, default: '' },
    qualification: { type: String, default: '' },
    degree: { type: String, default: '' },
    gender: { type: String, default: '' },
    age: { type: Number, default: null },
    locationDistanceKm: { type: Number, default: null },
    expectedSalaryLpa: { type: Number, default: 0, index: true },
    currentSalaryLpa: { type: Number, default: 0 },
    salaryDisplay: { type: String, default: '' },
    skills: [{ type: String, index: true }],
    languages: [{ type: String }],
    englishProficiency: { type: String, default: 'Professional / B2' },
    certifications: [{ type: String }],
    availability: { type: String, default: 'Serving Notice' },
    noticePeriodDays: { type: Number, default: 30, index: true },
    lwdDate: { type: String, default: '' },
    employmentType: { type: String, default: 'Full-time' },
    workMode: { type: String, default: 'Hybrid' },
    lastActive: { type: String, default: 'Today' },
    lastActiveMinutes: { type: Number, default: 60 },
    lastUpdatedDays: { type: Number, default: 0 },
    verified: { type: Boolean, default: true },
    premium: { type: Boolean, default: false },
    resumeAvailable: { type: Boolean, default: true },
    resumeRef: {
      provider: { type: String, default: 'cloudinary' },
      publicId: { type: String, default: '' },
      secureUrl: { type: String, default: '' },
    },
    // Protected contact fields — never exposed directly in list/profile without unlock record
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    maskedEmail: { type: String, default: '***@job360mail.demo' },
    maskedPhone: { type: String, default: '+91 98*** **000' },
    summary: { type: String, default: '' },
    employmentHistory: [
      {
        title: String,
        company: String,
        period: String,
        highlights: String,
      },
    ],
    educationList: [
      {
        degree: String,
        institution: String,
        year: String,
      },
    ],
    consent: {
      discoverableInLwd: { type: Boolean, default: true, index: true },
      allowResumeView: { type: Boolean, default: true },
      allowContactUnlock: { type: Boolean, default: true },
      shareCurrentSalary: { type: Boolean, default: false },
      visibilityScope: { type: String, default: 'Verified Employers Only' },
      consentUpdatedAt: { type: Date, default: Date.now },
    },
    syncStatus: {
      type: String,
      enum: ['Synced', 'Pending Verification', 'Sync Error'],
      default: 'Synced',
    },
    lastSyncedAt: { type: Date, default: Date.now },
    matchScore: { type: Number, default: 85 },
  },
  { timestamps: true, collection: 'candidateprofiles' }
);

candidateProfileSchema.index({
  name: 'text',
  designation: 'text',
  currentCompany: 'text',
  skills: 'text',
  location: 'text',
  degree: 'text',
});

export default mongoose.model('CandidateProfile', candidateProfileSchema);
