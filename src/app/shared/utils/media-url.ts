/** Las fotos llegan como «/files/…», relativas al servidor de la API. */
export function mediaUrl(path: string, apiBaseUrl: string): string {
  return new URL(path, new URL(apiBaseUrl, document.baseURI)).href;
}
