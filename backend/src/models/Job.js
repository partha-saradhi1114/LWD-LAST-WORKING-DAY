import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'CompanyUser' },
    title: { type: String, required: true, trim: true },
    department: { type: String, default: 'Engineering' },
    location: { type: String, required: true },
    workMode: { type: String, enum: ['Fulltime', 'Hybrid', 'Remote', 'Onsite'], default: 'Hybrid' },
    employmentType: { type: String, enum: ['Full-time', 'Part-time', 'Contract', 'Internship'], default: 'Full-time' },
    experience: { type: String, default: '2 - 5 Years' },
    experienceMin: { type: Number, default: 0 },
    experienceMax: { type: Number, default: 10 },
    candidateRequirement: {
      experienceType: { type: String, enum: ['Any', 'Fresher Only', 'Experienced Only'], default: 'Any' },
      minExperience: { type: String, default: 'Fresher' },
      maxExperience: { type: String, default: '' },
      minMonthlySalary: { type: String, default: '' },
      maxMonthlySalary: { type: String, default: '' },
      offerBonus: { type: String, enum: ['Yes', 'No', ''], default: '' },
    },
    gender: { type: String, enum: ['Any', 'Male', 'Female', 'Other'], default: 'Any' },
    openingsCount: { type: Number, min: 1, default: 1 },
    noticePeriod: { type: String, default: 'Up to 30 Days' },
    negotiation: { type: String, default: 'Negotiable' },
    salaryRange: { type: String, default: 'Competitive' },
    skills: [{ type: String }],
    preferredLanguages: [{ type: String, trim: true }],
    description: { type: String, required: true },
    jobTimings: { type: String, default: '' },
    interviewDetails: { type: String, default: '' },
    aboutCompany: {
      companyName: { type: String, default: '' },
      contactFirstName: { type: String, default: '' },
      contactLastName: { type: String, default: '' },
      contactPersonName: { type: String, default: '' },
      phoneNumber: { type: String, default: '' },
      emailId: { type: String, default: '' },
      contactPersonProfile: { type: String, default: 'HR/Recruiter' },
      organizationSize: { type: String, default: '11 - 50' },
      hiringUrgency: { type: String, default: 'Immediately (1-2 weeks)' },
      hiringFrequency: { type: String, default: 'Not sure' },
      jobAddress: { type: String, default: '' },
    },
    status: { type: String, enum: ['Active', 'Paused', 'Archived'], default: 'Active', index: true },
    viewsCount: { type: Number, default: 0 },
    job360JobId: { type: String, default: null, index: true },
    syncStatus: { type: String, enum: ['Local', 'Synced', 'Sync Error'], default: 'Local' },
  },
  { timestamps: true, collection: 'jobs' }
);

export default mongoose.model('Job', jobSchema);
