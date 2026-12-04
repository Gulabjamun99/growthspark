import { getSupabaseServer } from '../_lib/engine.js';

export default async function handler(req, res) {
  const { slug } = req.query || {};
  if (!slug) {
    res.writeHead(302, { Location: '/' });
    return res.end();
  }

  try {
    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from('tracked_links')
      .select('id, destination_url, clicks')
      .eq('slug', String(slug))
      .limit(1);

    if (error || !data || data.length === 0) {
      res.writeHead(302, { Location: '/' });
      return res.end();
    }

    const row = data[0];
    const nextClicks = (Number(row.clicks) || 0) + 1;

    await supabase
      .from('tracked_links')
      .update({ clicks: nextClicks })
      .eq('id', row.id);

    const dest = row.destination_url && /^https?:\/\//i.test(row.destination_url)
      ? row.destination_url
      : '/';

    res.writeHead(302, {
      Location: dest,
      'Cache-Control': 'no-store, max-age=0',
    });
    return res.end();
  } catch {
    res.writeHead(302, { Location: '/' });
    return res.end();
  }
}
