const net = require('net');

const host = 'db.trdosdhgzzmscfagtsfa.supabase.co';
const port = 5432;

const client = new net.Socket();

console.log(`Checking connection to ${host}:${port}...`);

client.setTimeout(5000);

client.connect(port, host, () => {
  console.log('SUCCESS: Connected to host!');
  client.destroy();
});

client.on('error', (err) => {
  console.error('ERROR: Could not connect:', err.message);
  client.destroy();
});

client.on('timeout', () => {
  console.error('ERROR: Connection timed out.');
  client.destroy();
});
