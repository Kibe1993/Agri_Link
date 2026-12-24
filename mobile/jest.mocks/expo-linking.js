function parse(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.host + parsed.pathname;
    const queryParams = {};
    parsed.searchParams.forEach((value, key) => {
      if (key in queryParams) {
        const existing = queryParams[key];
        if (Array.isArray(existing)) {
          existing.push(value);
        } else {
          queryParams[key] = [existing, value];
        }
      } else {
        queryParams[key] = value;
      }
    });
    return {
      path: path.replace(/^\/+/, "") || null,
      queryParams,
      scheme: parsed.protocol.replace(":", ""),
      host: parsed.host || null,
    };
  } catch {
    return { path: null, queryParams: null, scheme: null, host: null };
  }
}

module.exports = { parse };