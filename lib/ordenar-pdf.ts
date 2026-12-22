// Junta el índice interno del PDF, que muchos programas dejan repartido por todo el archivo. Así el visor muestra la primera
// página leyendo solo una parte. No cambia las páginas ni las imágenes. Si el archivo no se puede ordenar, se sube como está.
export async function ordenarPdf(original: File, maximo: number): Promise<File> {
  try {
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(await original.arrayBuffer(), { updateMetadata: false });
    const paginas = pdf.getPageCount();
    const bytes = await pdf.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
    if (!paginas || bytes.length > maximo) return original;
    return new File([bytes as Uint8Array<ArrayBuffer>], original.name, { type: "application/pdf" });
  } catch { return original; }
}
