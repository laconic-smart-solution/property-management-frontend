module.exports = {
  apps: [
    {
      name: "admin-host",
      cwd: "C:\\Users\\laconic_24\\Desktop\\property-management-frontend",
      script: "cmd.exe",
      args: "/c yarn workspace @repo/admin-host preview -- --host 0.0.0.0 --port 7006",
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
      cwd: "C:\\Users\\laconic_24\\Desktop\\property-management-frontend",
      script: "cmd.exe",
      args: "/c yarn workspace @repo/customer-app preview -- --host 0.0.0.0 --port 7007",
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