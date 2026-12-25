// The export needs the login token, which a plain link can't send. So the data is fetched
// first and then handed to the browser as a file.
export function downloadJson(data: unknown, fileName: string): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Wait until the browser has started the download
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
