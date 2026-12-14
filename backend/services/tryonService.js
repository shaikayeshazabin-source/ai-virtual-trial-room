import { uploadRemoteUrlToCloudinary } from './cloudinaryService.js';
import { generateAiTryOnWithProvider } from './vtonProviderService.js';

export async function executeRealAiTryOn(
  { userImageUrl, garmentImageUrl, product },
  {
    providerFn = generateAiTryOnWithProvider,
    mirrorToCloudinaryFn = uploadRemoteUrlToCloudinary,
  } = {}
) {
  const startedAt = performance.now();

  const providerResult = await providerFn({
    userImageUrl,
    garmentImageUrl,
    product,
  });

  // Mirror generated image to Cloudinary so ephemeral provider URLs never expire
  const storedResult = await mirrorToCloudinaryFn(providerResult.outputUrl, {
    folder: 'tryon-results',
  });

  const processingMs = Number((performance.now() - startedAt).toFixed(2));

  return {
    provider: providerResult.provider,
    providerJobId: providerResult.jobId,
    resultImageUrl: storedResult.secureUrl,
    resultPublicId: storedResult.publicId,
    processingMs,
  };
}
