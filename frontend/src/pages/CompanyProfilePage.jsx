import { useEffect, useState } from 'react';
import { Building2, Globe, MapPin, Users, BadgeCheck, Save, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { companyApi } from '../services/api';

export default function CompanyProfilePage() {
  const { company, updateCompany, backendConnected, notify } = useWorkspace();
  const { permissions } = useAuth();
  const [form, setForm] = useState(company);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    setForm(company);
  }, [company]);

  const capitalizeFirstLetter = (val) =>
    String(val || '').replace(/^(\s*)([a-z])/, (_, ws, ch) => ws + ch.toUpperCase());

  const handleCompanyNameChange = (raw) => {
    const hadDigits = /\d/.test(raw);
    const cleaned = capitalizeFirstLetter(raw.replace(/\d+/g, ''));
    setForm((prev) => ({ ...prev, name: cleaned }));
    setFieldErrors((prev) => ({
      ...prev,
      name: hadDigits ? 'Company name does not allow numbers.' : '',
    }));
  };

  const handleDescriptionChange = (raw) => {
    const formatted = capitalizeFirstLetter(raw);
    setForm((prev) => ({ ...prev, description: formatted }));
    setFieldErrors((prev) => ({ ...prev, description: '' }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      notify('Only PNG, JPEG, or WebP logo images are allowed.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('Logo image size must not exceed 2 MB.', 'error');
      return;
    }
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
    const trimmedName = String(form.name || '').trim();
    const trimmedDescription = String(form.description || '').trim();
    const trimmedWebsite = String(form.website || '').trim();
    const trimmedIndustry = capitalizeFirstLetter(String(form.industry || '').trim());
    const trimmedLocation = capitalizeFirstLetter(String(form.location || '').trim());
    const nextErrors = {};

    if (trimmedName.length < 2) {
      nextErrors.name = 'Company name must be at least 2 characters.';
    } else if (/\d/.test(trimmedName)) {
      nextErrors.name = 'Company name does not allow numbers.';
    } else if (!/^[A-Z]/.test(trimmedName)) {
      nextErrors.name = 'Company name must start with a capital letter.';
    }

    if (trimmedDescription && !/^[A-Z]/.test(trimmedDescription)) {
      nextErrors.description = 'Company description must start with a capital letter.';
    }

    if (trimmedWebsite && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmedWebsite)) {
      nextErrors.website = 'Company website must start with http:// or https://';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      notify(Object.values(nextErrors)[0], 'error');
      return;
    }

    setFieldErrors({});
    updateCompany({
      ...form,
      name: trimmedName,
      industry: trimmedIndustry,
      location: trimmedLocation,
      website: trimmedWebsite,
      description: trimmedDescription,
    });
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
              value={form.name || ''}
              onChange={(e) => handleCompanyNameChange(e.target.value)}
              placeholder="e.g. Acme Technologies"
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
            {fieldErrors.name && (
              <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                {fieldErrors.name}
              </p>
            )}
          </div>
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              Industry
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.industry || ''}
              onChange={(e) => setForm({ ...form, industry: capitalizeFirstLetter(e.target.value) })}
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
              value={form.location || ''}
              onChange={(e) => setForm({ ...form, location: capitalizeFirstLetter(e.target.value) })}
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
          </div>
          <div>
            <label className="font-bold mb-1 flex items-center gap-1" style={{ color: 'var(--lwd-text-secondary)' }}>
              <Globe className="w-3.5 h-3.5" /> Website
            </label>
            <input
              disabled={!permissions.manageCompany}
              value={form.website || ''}
              onChange={(e) => {
                setForm({ ...form, website: e.target.value });
                setFieldErrors((prev) => ({ ...prev, website: '' }));
              }}
              placeholder="https://company.com"
              className="w-full px-3 py-2 lwd-input disabled:opacity-60"
            />
            {fieldErrors.website && (
              <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
                {fieldErrors.website}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1" style={{ color: 'var(--lwd-text-secondary)' }}>
            Company Description
          </label>
          <textarea
            rows={4}
            disabled={!permissions.manageCompany}
            value={form.description || ''}
            onChange={(e) => handleDescriptionChange(e.target.value)}
            placeholder="Describe your company, culture, and hiring focus..."
            className="w-full px-3 py-2 lwd-input disabled:opacity-60"
          />
          {fieldErrors.description && (
            <p className="text-[11px] font-semibold mt-1" style={{ color: 'var(--lwd-danger)' }}>
              {fieldErrors.description}
            </p>
          )}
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
