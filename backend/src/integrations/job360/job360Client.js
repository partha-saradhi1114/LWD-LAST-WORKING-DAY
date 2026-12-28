/**
 * Separated Job360 Authenticated REST Client.
 * Never claims live integration unless JOB360_MODE === 'live' AND JOB360_API_KEY is supplied.
 */
export function getJob360Status() {
  const mode = process.env.JOB360_MODE || 'sandbox';
  const apiBaseUrl = process.env.JOB360_API_BASE_URL || 'https://api.job360.example/v1';
  const hasApiKey = Boolean(process.env.JOB360_API_KEY);
  const liveConnected = mode === 'live' && hasApiKey;

  return {
    connected: liveConnected,
    mode: liveConnected ? 'live' : 'sandbox',
    apiBaseUrl,
    hasApiKey,
    note: liveConnected
      ? 'Connected to live Job360 REST API.'
      : 'Running in isolated Job360 Sandbox mode. Supply JOB360_MODE=live and JOB360_API_KEY in backend/.env to connect live.',
  };
}

export async function fetchEligibleCandidatesFromJob360({ updatedSince } = {}) {
  const status = getJob360Status();

  if (!status.connected) {
    return {
      sourceMode: 'Sandbox Pull',
      candidates: [],
    };
  }

  const url = new URL(`${status.apiBaseUrl.replace(/\/$/, '')}/candidates/eligible`);
  if (updatedSince) url.searchParams.set('updatedSince', updatedSince);

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${process.env.JOB360_API_KEY}`,
      'X-LWD-Integration-Client': 'lwd-employer-portal',
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Job360 API responded with HTTP ${response.status}`);
  }

  const data = await response.json();
  const candidates = Array.isArray(data?.data?.candidates)
    ? data.data.candidates
    : Array.isArray(data?.candidates)
      ? data.candidates
      : [];
  return {
    sourceMode: 'Live REST API Pull',
    candidates,
  };
}

export async function syncJobToJob360(job, action = 'upsert') {
  const status = getJob360Status();
  if (!status.connected) {
    return { synced: false, mode: 'sandbox' };
  }

  const base = status.apiBaseUrl.replace(/\/$/, '');
  const url = action === 'delete' && job.job360JobId ? `${base}/jobs/${job.job360JobId}` : `${base}/jobs/sync`;
  const method = action === 'delete' ? 'DELETE' : 'POST';

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.JOB360_API_KEY}`,
      'X-LWD-Integration-Client': 'lwd-employer-portal',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: action === 'delete' ? undefined : JSON.stringify({ lwdJobId: job._id.toString(), ...job.toObject() }),
  });

  if (!response.ok) {
    throw new Error(`Job360 job sync failed with HTTP ${response.status}`);
  }
  const data = await response.json().catch(() => ({}));
  return { synced: true, job360JobId: data?.job360JobId || job.job360JobId || null };
}

export async function fetchCandidateResumeFileFromJob360(resumeId) {
  const status = getJob360Status();
  if (!status.connected) {
    throw new Error('Job360 is not connected in live mode.');
  }

  const base = status.apiBaseUrl.replace(/\/$/, '');
  const pathTemplate = process.env.JOB360_RESUME_DOWNLOAD_PATH || '/resumes/:id/download';
  const path = pathTemplate.replace(':id', encodeURIComponent(resumeId));
  const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${process.env.JOB360_API_KEY}`,
      'X-LWD-Integration-Client': 'lwd-employer-portal',
    },
  });

  if (!response.ok) {
    throw new Error(`Job360 resume fetch responded with HTTP ${response.status}`);
  }

  return response;
}
