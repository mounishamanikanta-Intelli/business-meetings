
export async function getSimilarConferences(conferenceId: string) {
  console.log('🔍 API: Fetching real-time conferences from Sanity CMS...');
  console.log(process.env.MAIN_SITE_URL);
  const response = await fetch('https://intelliglobalconferences.com/api/similar-conferences/' + conferenceId);

  const similarConferences = await response.json();

  return similarConferences;
}