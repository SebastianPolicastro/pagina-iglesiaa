// Solo para las pruebas: el sitio cree que le habla al almacenamiento de archivos de Vercel, pero le habla al que levanta permisos.test.mjs. Nada sale a internet.
// Se carga antes que el sitio: NODE_OPTIONS="--require ./test/e2e/almacen.cjs" npm start
const ALMACEN = "http://localhost:4010", original = globalThis.fetch;
process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_prueba_prueba";
process.env.VERCEL_BLOB_API_URL = `${ALMACEN}/api`;
globalThis.fetch = (pedido, opciones) => {
  const url = new URL(pedido.url ?? pedido);
  return original(url.hostname.endsWith(".blob.vercel-storage.com") ? ALMACEN + url.pathname : pedido, opciones);
};
