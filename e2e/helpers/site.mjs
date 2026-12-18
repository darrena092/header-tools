import http from 'node:http';

/**
 * A local website that reports the request headers it received. The same server
 * answers on two hosts, which gives the tests a site that rules match
 * (localhost) and one they do not (127.0.0.1).
 */
export async function startSite() {
  const server = http.createServer((request, response) => {
    response.setHeader('content-type', 'text/plain');
    response.setHeader('cache-control', 'no-store');
    response.setHeader('x-powered-by', 'e2e');
    response.end(JSON.stringify(request.headers));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    port,
    matching: `http://localhost:${port}/`,
    other: `http://127.0.0.1:${port}/`,
    close: () => server.close(),
  };
}
