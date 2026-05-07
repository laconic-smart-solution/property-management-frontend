module.exports = {
  apps: [
    {
      name: "admin-host",
      cwd: "C:\\Users\\SV03\\Documents\\GitHub\\property-management-frontend",
      script: "yarn",
      args: "workspace @repo/admin-host start -- --host 0.0.0.0 --port 7006",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
    },
    {
      name: "customer-app",
      cwd: "C:\\Users\\SV03\\Documents\\GitHub\\property-management-frontend",
      script: "yarn",
      args: "workspace @repo/customer-app start -- --host 0.0.0.0 --port 7007",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};