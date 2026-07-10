module.exports = {
  apps: [
    {
      name: 'adm-web',
      script: 'node_modules/next/dist/bin/next',
      // -H 127.0.0.1: loopback-only, matching the DB port hardening in
      // SECURITY_AUDIT.md. Nginx (the only legitimate path to this app —
      // confirmed every vhost proxies via 127.0.0.1:3120) sets X-Real-IP
      // to its own view of the connecting IP; if the app were reachable
      // directly, that header could be spoofed, defeating the new
      // per-IP rate limiting on llhRegistrations.create outright.
      args: 'start -H 127.0.0.1 -p 3120',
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
