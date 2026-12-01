export function supportsStudioImage(provider: string, model: string) {
  return provider === "openai" ? /^gpt-image-[a-z0-9.-]+$/i.test(model) :
    provider === "google" && /^gemini-3-pro-image(?:-preview)?$/.test(model);
}
