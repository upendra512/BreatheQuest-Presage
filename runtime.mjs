export function parsePort(value, fallback=4173) {
  const text=String(value??fallback);
  if(!/^\d+$/.test(text))throw Error('PORT must be an integer from 1 to 65535.');
  const port=Number(text);
  if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error('PORT must be an integer from 1 to 65535.');
  return port;
}

export function keyReady(key){return typeof key==='string'&&key.trim().length>0;}
