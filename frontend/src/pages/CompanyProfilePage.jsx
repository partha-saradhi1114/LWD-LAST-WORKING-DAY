import { useEffect, useState } from 'react';
import { Building2, Globe, MapPin, Users, BadgeCheck, Save, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { companyApi } from '../services/api';

export default function CompanyProfilePage() {
  const { company, updateCompany, backendConnected, notify } = useWorkspace();
  const { permissions } = useAuth();
  const [form, setForm] = useState(company);

  useEffect(() => {
    setForm(company);
  }, [company]);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!backendConnected) {
      notify('Logo preview staged for Cloudinary upload when backend connects.', 'info');
      return;
    }
    const fd = new FormData();
    fd.append('logo', file);
    try {
      const res = await companyApi.uploadLogo(fd);
      if (res.data?.uploaded && res.data?.company) {
        setForm(res.data.company);
        notify('Company logo uploaded to Cloudinary.');
      } else {
        notify(res.data?.message || 'Cloudinary keys not configured in .env.', 'info');
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Logo upload failed.', 'error');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateCompany(form);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
          Company Profile Management
        </h1>
        <p className="text-xs mt-0.5" style={{ color: 'var(--lwd-text-muted)' }}>
          Manage your employer branding, verification status, and public Job360 company card
        </p>
      </div>

      {/* Overview Header Card */}
      <div className="lwd-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-white shadow-md"
            style={{ background: 'var(--lwd-sidebar-active-bg)' }}
          >
            {form.shortCode}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold font-display" style={{ color: 'var(--lwd-text)' }}>
                {form.name}
              </h2>
              <span
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
                style={{ backgroundColor: 'var(--lwd-success-soft)', color: 'var(--lwd-success)' }}
              >
                <BadgeCheck className="w-3.5 h-3.5" /> {form.verificationStatus}
              </span>
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              {form.industry} • {form.size} • {form.location}
            </p>
          </div>
        </div>

        <label
          className="px-3.5 py-2 text-xs font-semibold rounded-xl border inline-flex items-center gap-1.5 cursor-pointer"
          style={{ borderColor: 'var(--lwd-border-strong)', color: 'var(--lwd-text)' }}
        >
          <Upload className="w-3.5 h-3.5" /> Upload Logo (Cloudinary)
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
        </label>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="lwd-card p-6 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <Building2 className="w-3.5 h-3.5" /> Company Name
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
          </div>
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Industry
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <Users className="w-3.5 h-3.5" /> Company Size
            </label>
            <select
              disabled={!permissions.manageCompany}
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            >
              <option>1 - 50 Employees</option>
              <option>50 - 250 Employees</option>
              <option>250 - 500 Employees</option>
              <option>500 - 2000 Employees</option>
              <option>2000+ Employees</option>
            </select>
          </div>
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <MapPin className="w-3.5 h-3.5" /> Office Location
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
          </div>
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <Globe className="w-3.5 h-3.5" /> Website
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Company Description
          </label>
          <textarea
            rows={4}
            disabled={!permissions.manageCompany}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 lwd-input disabled:opacity-60"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          {!permissions.manageCompany ? (
            <span className="text-[11px] font-semibold" style={{ color: 'var(--lwd-warning)' }}>
              Read-only view: Only Company Admin or HR Manager can edit company details.
            </span>
          ) : (
            <span className="text-[11px]" style={{ color: 'var(--lwd-text-muted)' }}>
              Changes sync to your public job postings.
            </span>
          )}

          {permissions.manageCompany && (
            <button type="submit" className="px-5 py-2.5 font-bold lwd-btn-primary flex items-center gap-1.5 cursor-pointer">
              <Save className="w-4 h-4" /> Save Company Profile
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
