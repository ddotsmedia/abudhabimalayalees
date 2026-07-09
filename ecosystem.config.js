module.exports = {
  apps: [
    {
      name: 'adm-web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3120',
      cwd: '/opt/abudhabimalayalees',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: '3120',
      },
      max_memory_restart: '600M',
      autorestart: true,
    },
  ],
};
