module.exports = {
  apps: [
    {
      name: 'admin-host',
      cwd: 'C:\\Users\\laconic_24\\Desktop\\property-management-frontend\\apps\\admin-host',
      script: '../../node_modules/serve/build/main.js',
      args: '-s dist -l 7006',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      }
    },

    {
      name: 'customer-app',
      cwd: 'C:\\Users\\laconic_24\\Desktop\\property-management-frontend\\apps\\customer-app',
      script: '../../node_modules/serve/build/main.js',
      args: '-s dist -l 7007',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      }
    }
  ]
};