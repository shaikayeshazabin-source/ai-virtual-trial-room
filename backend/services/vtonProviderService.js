import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isVtonProviderConfigured() {
  return Boolean(env.vtonApiKey && ['fashn', 'replicate', 'fal'].includes(env.vtonProvider));
}

export function assertVtonConfigured() {
  if (!env.vtonApiKey) {
    throw new ApiError(
      503,
      `Dedicated Virtual Try-On API key is not configured for provider '${env.vtonProvider}'. Set VTON_API_KEY in backend/.env.`,
      { code: 'VTON_API_NOT_CONFIGURED', provider: env.vtonProvider }
    );
  }
  if (!['fashn', 'replicate', 'fal'].includes(env.vtonProvider)) {
    throw new ApiError(
      503,
      `Unsupported VTON_PROVIDER '${env.vtonProvider}'. Supported: fashn, replicate, fal.`,
      { code: 'VTON_PROVIDER_INVALID' }
    );
  }
}

function mapCategoryForProvider(category, provider) {
  const cat = (category || '').toLowerCase();
  if (cat === 'dresses') return provider === 'replicate' ? 'dresses' : 'one-pieces';
  if (cat === 'trousers') return provider === 'replicate' ? 'lower_body' : 'bottoms';
  return provider === 'replicate' ? 'upper_body' : 'tops';
}

function handleProviderHttpError(status, payload, provider) {
  const detail =
    payload?.error?.message ||
    payload?.detail ||
    payload?.message ||
    (typeof payload?.error === 'string' ? payload.error : '') ||
    `HTTP ${status}`;

  if (status === 401 || status === 403) {
    throw new ApiError(502, `Virtual Try-On provider (${provider}) authentication failed: ${detail}`, {
      code: 'VTON_PROVIDER_AUTH_ERROR',
    });
  }
  if (status === 402) {
    throw new ApiError(402, `Virtual Try-On provider (${provider}) quota or credits exhausted: ${detail}`, {
      code: 'VTON_PROVIDER_QUOTA_EXCEEDED',
    });
  }
  if (status === 429) {
    throw new ApiError(429, `Virtual Try-On provider (${provider}) rate limit reached. Please retry shortly.`, {
      code: 'VTON_PROVIDER_RATE_LIMIT',
    });
  }
  if (status === 422 || status === 400) {
    throw new ApiError(422, `Virtual Try-On provider rejected input images: ${detail}`, {
      code: 'VTON_INVALID_INPUT',
    });
  }
  throw new ApiError(502, `Virtual Try-On provider (${provider}) error: ${detail}`, {
    code: 'VTON_PROVIDER_ERROR',
  });
}

async function fetchJson(url, options, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(url, options);
  } catch (err) {
    throw new ApiError(504, `Failed to reach Virtual Try-On API: ${err.message}`, {
      code: 'VTON_NETWORK_ERROR',
    });
  }

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  return { response, data };
}

async function runFashnTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl) {
  const baseUrl = (env.vtonApiUrl || 'https://api.fashn.ai/v1').replace(/\/$/, '');
  const headers = {
    Authorization: `Bearer ${env.vtonApiKey}`,
    'Content-Type': 'application/json',
  };

  const { response, data } = await fetchJson(
    `${baseUrl}/run`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model_image: userImageUrl,
        garment_image: garmentImageUrl,
        category: mapCategoryForProvider(product.category, 'fashn'),
        mode: 'quality',
      }),
    },
    fetchImpl
  );

  if (!response.ok) {
    handleProviderHttpError(response.status, data, 'fashn');
  }

  const jobId = data.id;
  if (!jobId) {
    throw new ApiError(502, 'FASHN API did not return a prediction job ID.', {
      code: 'VTON_INVALID_RESPONSE',
    });
  }

  const deadline = Date.now() + env.vtonTimeoutMs;
  while (Date.now() < deadline) {
    await sleep(env.vtonPollIntervalMs);
    const poll = await fetchJson(`${baseUrl}/status/${jobId}`, { method: 'GET', headers }, fetchImpl);
    if (!poll.response.ok) {
      handleProviderHttpError(poll.response.status, poll.data, 'fashn');
    }

    if (poll.data.status === 'completed') {
      const outputUrl = Array.isArray(poll.data.output) ? poll.data.output[0] : poll.data.output;
      if (!outputUrl) {
        throw new ApiError(502, 'FASHN API completed without an output image URL.');
      }
      return { jobId, provider: 'fashn', outputUrl };
    }
    if (poll.data.status === 'failed') {
      throw new ApiError(
        502,
        `FASHN AI generation failed: ${poll.data.error?.message || 'Processing error'}`,
        { code: 'VTON_GENERATION_FAILED' }
      );
    }
  }

  throw new ApiError(504, 'Virtual Try-On AI request timed out while waiting for FASHN result.', {
    code: 'VTON_TIMEOUT',
  });
}

async function runReplicateTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl) {
  const baseUrl = (env.vtonApiUrl || 'https://api.replicate.com/v1').replace(/\/$/, '');
  const headers = {
    Authorization: `Bearer ${env.vtonApiKey}`,
    'Content-Type': 'application/json',
  };

  const { response, data } = await fetchJson(
    `${baseUrl}/predictions`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        version: env.vtonModelVersion,
        input: {
          human_img: userImageUrl,
          garm_img: garmentImageUrl,
          garment_des: `${product.brand} ${product.name} (${product.fabric})`,
          category: mapCategoryForProvider(product.category, 'replicate'),
        },
      }),
    },
    fetchImpl
  );

  if (!response.ok) {
    handleProviderHttpError(response.status, data, 'replicate');
  }

  const jobId = data.id;
  const pollUrl = data.urls?.get || `${baseUrl}/predictions/${jobId}`;
  const deadline = Date.now() + env.vtonTimeoutMs;

  while (Date.now() < deadline) {
    await sleep(env.vtonPollIntervalMs);
    const poll = await fetchJson(pollUrl, { method: 'GET', headers }, fetchImpl);
    if (!poll.response.ok) {
      handleProviderHttpError(poll.response.status, poll.data, 'replicate');
    }

    if (poll.data.status === 'succeeded') {
      const outputUrl = Array.isArray(poll.data.output) ? poll.data.output[0] : poll.data.output;
      if (!outputUrl) {
        throw new ApiError(502, 'Replicate prediction succeeded without an output image URL.');
      }
      return { jobId, provider: 'replicate', outputUrl };
    }
    if (poll.data.status === 'failed' || poll.data.status === 'canceled') {
      throw new ApiError(
        502,
        `Replicate IDM-VTON failed: ${poll.data.error || poll.data.status}`,
        { code: 'VTON_GENERATION_FAILED' }
      );
    }
  }

  throw new ApiError(504, 'Virtual Try-On AI request timed out while waiting for Replicate.', {
    code: 'VTON_TIMEOUT',
  });
}

async function runFalTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl) {
  const endpoint = env.vtonApiUrl || 'https://queue.fal.run/fal-ai/fashn/tryon/v1.5';
  const headers = {
    Authorization: `Key ${env.vtonApiKey}`,
    'Content-Type': 'application/json',
  };

  const { response, data } = await fetchJson(
    endpoint,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model_image: userImageUrl,
        garment_image: garmentImageUrl,
        category: mapCategoryForProvider(product.category, 'fal'),
      }),
    },
    fetchImpl
  );

  if (!response.ok) {
    handleProviderHttpError(response.status, data, 'fal');
  }

  const jobId = data.request_id || `fal-${Date.now()}`;
  const statusUrl = data.status_url;
  const responseUrl = data.response_url;

  if (!statusUrl || !responseUrl) {
    const directUrl = data.images?.[0]?.url || data.image?.url;
    if (directUrl) return { jobId, provider: 'fal', outputUrl: directUrl };
    throw new ApiError(502, 'FAL API did not return queue URLs or output image.');
  }

  const deadline = Date.now() + env.vtonTimeoutMs;
  while (Date.now() < deadline) {
    await sleep(env.vtonPollIntervalMs);
    const poll = await fetchJson(statusUrl, { method: 'GET', headers }, fetchImpl);
    if (!poll.response.ok) {
      handleProviderHttpError(poll.response.status, poll.data, 'fal');
    }

    if (poll.data.status === 'COMPLETED') {
      const resultRes = await fetchJson(responseUrl, { method: 'GET', headers }, fetchImpl);
      if (!resultRes.response.ok) {
        handleProviderHttpError(resultRes.response.status, resultRes.data, 'fal');
      }
      const outputUrl = resultRes.data.images?.[0]?.url || resultRes.data.image?.url;
      if (!outputUrl) {
        throw new ApiError(502, 'FAL try-on completed without an output image URL.');
      }
      return { jobId, provider: 'fal', outputUrl };
    }
    if (poll.data.status === 'FAILED') {
      throw new ApiError(502, 'FAL try-on job failed.', { code: 'VTON_GENERATION_FAILED' });
    }
  }

  throw new ApiError(504, 'Virtual Try-On AI request timed out while waiting for FAL.', {
    code: 'VTON_TIMEOUT',
  });
}

export async function generateAiTryOnWithProvider(
  { userImageUrl, garmentImageUrl, product },
  fetchImpl = fetch
) {
  assertVtonConfigured();

  if (env.vtonProvider === 'replicate') {
    return runReplicateTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl);
  }
  if (env.vtonProvider === 'fal') {
    return runFalTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl);
  }
  return runFashnTryOn({ userImageUrl, garmentImageUrl, product }, fetchImpl);
}
