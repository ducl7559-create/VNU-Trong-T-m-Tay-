const { exec } = require('child_process');

function startTunnel() {
  console.log('Starting localtunnel...');
  // Use npx localtunnel and automatically accept the installation prompt
  const child = exec('npx -y localtunnel --port 3000 --subdomain cam-nang-vnu-hoalac');
  
  child.stdout.on('data', (data) => {
    console.log(`[localtunnel] ${data.trim()}`);
  });
  
  child.stderr.on('data', (data) => {
    console.error(`[localtunnel err] ${data.trim()}`);
  });
  
  child.on('close', (code) => {
    console.log(`localtunnel process exited with code ${code}. Restarting in 3 seconds...`);
    setTimeout(startTunnel, 3000);
  });
}

startTunnel();
