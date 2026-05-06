const axios = require('axios');

async function check() {
  try {
    const response = await axios.get('http://localhost:3001/draws/megasena');
    const draw = response.data[0];
    console.log('Contest Number:', draw.contestNumber);
    console.log('Draw Date (raw):', draw.drawDate);
    console.log('Parsed Date UTC string:', new Date(draw.drawDate).toUTCString());
    console.log('Formatted Date (pt-BR, UTC):', new Date(draw.drawDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' }));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

check();
