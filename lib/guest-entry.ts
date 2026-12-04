/** Keep the guest form's destinations identical in the native server and the hash router. */
export function guestDestination(params: URLSearchParams) {
  if (params.get('view') === 'data') return '/control?view=data';
  const rehearsal = params.get('rehearse');
  if (rehearsal && /^[a-z]{1,24}$/.test(rehearsal)) {
    const query = new URLSearchParams({ rehearse: rehearsal });
    if (params.get('guided') === '1') query.set('guided', '1');
    return '/control?' + query.toString();
  }
  const mission = params.get('mission');
  return mission && ['BLACKOUT', 'TSUNAMI', 'CASCADE'].includes(mission)
    ? '/control?mission=' + mission : '/control';
}
