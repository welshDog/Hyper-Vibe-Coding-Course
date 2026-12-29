/** A link real money can go through: not missing, and not Stripe test mode. */
export function isLiveLink(url: string | undefined): url is string {
  return !!url && url.startsWith('https://') && !url.includes('/test_')
}
