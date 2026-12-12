import mongoose from 'mongoose';

const integrationConfigSchema = new mongoose.Schema(
  {
    provider: { type: String, default: 'job360', unique: true },
    apiBaseUrl: { type: String, default: 'https://api.job360.example/v1' },
    webhookUrl: { type: String, default: 'http://localhost:5000/api/integrations/job360/webhook' },
    syncFrequency: { type: String, default: 'Every 15 Minutes' },
    enforceConsent: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'integrationconfigs' }
);

export default mongoose.model('IntegrationConfig', integrationConfigSchema);
