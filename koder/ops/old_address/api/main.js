// scrollbrain.zyt.app was the first address. Send everyone to the new one.
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    return new Response(null, { status: 308, headers: { Location: 'https://pixelisdreaming.zyt.app' + pathname + search } });
  },
};
