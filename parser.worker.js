
self.onmessage = (event) => {
  const text = event.data;
  if (typeof text === 'string') {
    const parsedDomains = text
      .split(/\r?\n/)
      .map(line => {
        // Extract the first word which should be the domain, cleaning up extra info.
        const potentialDomain = line.trim().split(/[\s,;\t]+/)[0];
        return potentialDomain.toLowerCase();
      })
      .filter(d => d.length > 0 && d.includes('.') && !d.includes(' '));
    
    // Remove duplicates to ensure a clean list
    const uniqueDomains = [...new Set(parsedDomains)];

    self.postMessage(uniqueDomains);
  }
};
