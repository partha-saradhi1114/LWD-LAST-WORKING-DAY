import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import Company from '../models/Company.js';
import CompanyUser from '../models/CompanyUser.js';
import CandidateProfile from '../models/CandidateProfile.js';
import Subscription from '../models/Subscription.js';
import Transaction from '../models/Transaction.js';
import Job from '../models/Job.js';
import ShortlistFolder from '../models/ShortlistFolder.js';
import Shortlist from '../models/Shortlist.js';
import Application from '../models/Application.js';
import CandidateContact from '../models/CandidateContact.js';
import Notification from '../models/Notification.js';
import IntegrationConfig from '../models/IntegrationConfig.js';
import { syncJob360Candidates } from '../integrations/job360/job360SyncService.js';

async function runSeed() {
  await connectDatabase();

  let company = await Company.findOne({ name: 'Acme Talent Labs Pvt. Ltd.' });
  if (!company) {
    company = await Company.create({
      name: 'Acme Talent Labs Pvt. Ltd.',
      shortCode: 'AC',
      industry: 'Enterprise SaaS & Cloud Engineering',
      size: '250 - 500 Employees',
      website: 'https://acmetalent.example.com',
      location: 'Hyderabad, Telangana',
      description:
        'Acme Talent Labs builds high-reliability cloud infrastructure and AI developer tooling across Hyderabad, Bengaluru, and Pune.',
      verificationStatus: 'Verified Employer',
    });
  }

  const seedUsers = [
    {
      name: 'Meera Krishnan',
      email: 'meera.krishnan@acmecorp.demo',
      role: 'Company Admin',
      department: 'Talent Acquisition',
    },
    {
      name: 'Siddharth Nair',
      email: 'siddharth.nair@acmecorp.demo',
      role: 'HR Manager',
      department: 'People Operations',
    },
    {
      name: 'Kavya Deshmukh',
      email: 'kavya.d@acmecorp.demo',
      role: 'Recruiter',
      department: 'Engineering Hiring',
    },
    {
      name: 'Rohan Malhotra',
      email: 'rohan.m@acmecorp.demo',
      role: 'Hiring Manager',
      department: 'Platform Engineering',
    },
  ];

  let adminUser = null;
  for (const u of seedUsers) {
    let existing = await CompanyUser.findOne({ email: u.email });
    if (!existing) {
      const passwordHash = await CompanyUser.hashPassword('LwdEnterprise#2026');
      existing = await CompanyUser.create({
        companyId: company._id,
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        department: u.department,
        otpVerified: true,
        status: 'Active',
      });
    }
    if (u.email === 'meera.krishnan@acmecorp.demo') adminUser = existing;
  }

  await Subscription.findOneAndUpdate(
    { companyId: company._id },
    { $setOnInsert: { planId: 'growth', planName: 'Growth Pro', creditsBalance: 248 } },
    { upsert: true }
  );

  const txnCount = await Transaction.countDocuments({ companyId: company._id });
  if (txnCount === 0) {
    await Transaction.create([
      {
        companyId: company._id,
        userId: adminUser._id,
        type: 'Credit',
        credits: 250,
        description: 'Growth Pro Monthly Renewal — 250 Credits',
        amountDisplay: '₹14,999',
        status: 'Paid',
      },
      {
        companyId: company._id,
        userId: adminUser._id,
        type: 'Debit',
        credits: -1,
        description: 'Contact Unlock — Rahul Sharma (J360-IND-90231)',
        amountDisplay: '1 Credit',
        status: 'Completed',
      },
      {
        companyId: company._id,
        userId: adminUser._id,
        type: 'Debit',
        credits: -1,
        description: 'Contact Unlock — Arjun Verma (J360-IND-66409)',
        amountDisplay: '1 Credit',
        status: 'Completed',
      },
    ]);
  }

  const syncResult = await syncJob360Candidates(null, 'Sandbox Seed Sync');
  console.log('[LWD Seed] Job360 Sync Log:', syncResult.log.message);

  const [rahul, arjun, ananya, karthikeya] = await Promise.all([
    CandidateProfile.findOne({ job360CandidateId: 'J360-IND-90231' }),
    CandidateProfile.findOne({ job360CandidateId: 'J360-IND-66409' }),
    CandidateProfile.findOne({ job360CandidateId: 'J360-IND-88412' }),
    CandidateProfile.findOne({ job360CandidateId: 'J360-IND-22915' }),
  ]);

  let jobs = await Job.find({ companyId: company._id });
  if (jobs.length < 4) {
    const existingTitles = new Set(jobs.map((j) => j.title));
    const desiredJobs = [
      {
        companyId: company._id,
        createdBy: adminUser._id,
        title: 'Senior React & UI Architecture Engineer',
        department: 'Engineering',
        location: 'Hyderabad',
        workMode: 'Hybrid',
        employmentType: 'Full-time',
        experienceMin: 3,
        experienceMax: 6,
        salaryRange: '₹12 - 18 LPA',
        skills: ['React.js', 'TypeScript', 'Tailwind CSS', 'Node.js'],
        description:
          'Lead frontend architecture for our enterprise recruiter workspace, crafting high-density searchable tables, charts, and themeable design tokens.',
        status: 'Active',
        viewsCount: 640,
      },
      {
        companyId: company._id,
        createdBy: adminUser._id,
        title: 'Backend Node.js & MongoDB Engineer',
        department: 'Engineering',
        location: 'Pune',
        workMode: 'Remote',
        employmentType: 'Full-time',
        experienceMin: 4,
        experienceMax: 7,
        salaryRange: '₹15 - 22 LPA',
        skills: ['Node.js', 'Express.js', 'MongoDB', 'AWS', 'REST APIs'],
        description:
          'Build resilient Job360 synchronization pipelines, idempotent credit ledgers, and RBAC-protected REST services.',
        status: 'Active',
        viewsCount: 490,
      },
      {
        companyId: company._id,
        createdBy: adminUser._id,
        title: 'People Operations & Talent Partner',
        department: 'Human Resources',
        location: 'Hyderabad',
        workMode: 'Onsite',
        employmentType: 'Full-time',
        experienceMin: 2,
        experienceMax: 5,
        salaryRange: '₹6 - 9 LPA',
        skills: ['HR Management', 'Talent Acquisition', 'Communication', 'HRIS'],
        description:
          'Partner with engineering leads to streamline LWD candidate sourcing, interview scheduling, and onboarding.',
        status: 'Active',
        viewsCount: 310,
      },
      {
        companyId: company._id,
        createdBy: adminUser._id,
        title: 'Lead Product Designer — Design Systems',
        department: 'Design',
        location: 'Bengaluru',
        workMode: 'Hybrid',
        employmentType: 'Full-time',
        experienceMin: 5,
        experienceMax: 8,
        salaryRange: '₹18 - 25 LPA',
        skills: ['Figma', 'Design Systems', 'Accessibility', 'Prototyping'],
        description: 'Own visual direction across enterprise SaaS modules and design review standards.',
        status: 'Paused',
        viewsCount: 215,
      },
    ].filter((j) => !existingTitles.has(j.title));
    if (desiredJobs.length > 0) {
      await Job.create(desiredJobs);
    }
    jobs = await Job.find({ companyId: company._id });
  }

  let folders = await ShortlistFolder.find({ companyId: company._id });
  if (folders.length === 0) {
    folders = await ShortlistFolder.create([
      { companyId: company._id, name: 'Immediate LWD — Engineering', description: 'Joiners within 15 days' },
      { companyId: company._id, name: 'Leadership & Design Pipeline', description: 'Q1 2027 hiring targets' },
      { companyId: company._id, name: 'People & Growth Roles', description: 'HR & B2B Sales' },
    ]);
  }

  const slCount = await Shortlist.countDocuments({ companyId: company._id });
  if (slCount === 0 && rahul && arjun && ananya) {
    await Shortlist.create([
      {
        companyId: company._id,
        candidateId: rahul._id,
        addedBy: adminUser._id,
        folderId: folders[0]._id,
        folderName: folders[0].name,
        status: 'Interviewing',
        note: 'Strong React + Node portfolio. Immediate joiner after LWD completed.',
      },
      {
        companyId: company._id,
        candidateId: arjun._id,
        addedBy: adminUser._id,
        folderId: folders[0]._id,
        folderName: folders[0].name,
        status: 'Contacted',
        note: 'Great MongoDB & microservices depth. LWD on Dec 21.',
      },
      {
        companyId: company._id,
        candidateId: ananya._id,
        addedBy: adminUser._id,
        folderId: folders[2]._id,
        folderName: folders[2].name,
        status: 'Saved',
        note: 'Strong HRBP profile in Hyderabad, notice period ends Dec 24.',
      },
    ]);
  }

  const appCount = await Application.countDocuments({ companyId: company._id });
  if (appCount === 0 && rahul && arjun && ananya && karthikeya && jobs.length >= 3) {
    await Application.create([
      {
        companyId: company._id,
        jobId: jobs[0]._id,
        candidateId: rahul._id,
        stage: 'Technical Interview',
        source: 'Job360 Auto-Apply',
        recruiterNote: 'Passed screening call; panel round scheduled.',
        timeline: [
          { label: 'Applied via Job360', date: '2026-12-07' },
          { label: 'Moved to Screening', date: '2026-12-08' },
          { label: 'Scheduled Technical Interview', date: '2026-12-10' },
        ],
      },
      {
        companyId: company._id,
        jobId: jobs[1]._id,
        candidateId: arjun._id,
        stage: 'Screening',
        source: 'Job360 Matched',
        recruiterNote: 'Awaiting architecture case study availability.',
        timeline: [
          { label: 'Applied via Job360', date: '2026-12-09' },
          { label: 'Moved to Screening', date: '2026-12-11' },
        ],
      },
      {
        companyId: company._id,
        jobId: jobs[2]._id,
        candidateId: ananya._id,
        stage: 'HR Round',
        source: 'Job360 Auto-Apply',
        recruiterNote: 'High culture fit; salary expectations aligned.',
        timeline: [
          { label: 'Applied via Job360', date: '2026-12-09' },
          { label: 'Advanced to HR Round', date: '2026-12-12' },
        ],
      },
      {
        companyId: company._id,
        jobId: jobs[0]._id,
        candidateId: karthikeya._id,
        stage: 'Applied',
        source: 'Job360 Auto-Apply',
        recruiterNote: 'Junior profile — consider for associate frontend track.',
        timeline: [{ label: 'Applied via Job360', date: '2026-12-11' }],
      },
    ]);
  }

  const contactCount = await CandidateContact.countDocuments({ companyId: company._id });
  if (contactCount === 0 && rahul && arjun) {
    await CandidateContact.create([
      {
        companyId: company._id,
        candidateId: rahul._id,
        job360CandidateId: rahul.job360CandidateId,
        unlockedBy: adminUser._id,
        creditsCharged: 1,
        channel: 'Phone & Email',
        followUpStatus: 'Interview Scheduled',
        lastNote: 'Confirmed availability for technical panel.',
      },
      {
        companyId: company._id,
        candidateId: arjun._id,
        job360CandidateId: arjun.job360CandidateId,
        unlockedBy: adminUser._id,
        creditsCharged: 1,
        channel: 'Email Outreach',
        followUpStatus: 'Awaiting Reply',
        lastNote: 'Sent JD for Backend Node.js & MongoDB Engineer.',
      },
    ]);
  }

  const notifCount = await Notification.countDocuments({ companyId: company._id });
  if (notifCount === 0) {
    await Notification.create([
      {
        companyId: company._id,
        title: 'Job360 Sandbox Sync Completed',
        detail: `${syncResult.log.upserted} consented candidate profiles verified (${syncResult.log.skippedConsent} skipped per consent settings).`,
        unread: true,
      },
      {
        companyId: company._id,
        title: 'Immediate LWD Match: Rahul Sharma',
        detail: '97% match for Senior React & UI Architecture Engineer.',
        unread: true,
      },
    ]);
  }

  await IntegrationConfig.findOneAndUpdate(
    { provider: 'job360' },
    { $setOnInsert: { provider: 'job360' } },
    { upsert: true }
  );

  await mongoose.disconnect();
  console.log('[LWD Seed] Finished seeding lwd_database completely.');
}

runSeed().catch((err) => {
  console.error(err);
  process.exit(1);
});
