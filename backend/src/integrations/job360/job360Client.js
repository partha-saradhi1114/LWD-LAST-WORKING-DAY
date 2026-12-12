import { SANDBOX_JOB360_PAYLOAD } from './sandboxCandidates.js';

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
      candidates: SANDBOX_JOB360_PAYLOAD,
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
  return {
    sourceMode: 'Live REST API Pull',
    candidates: Array.isArray(data?.candidates) ? data.candidates : [],
  };
}
