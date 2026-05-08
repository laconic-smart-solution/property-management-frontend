module.exports = {
  apps: [
    {
      name: "admin-host",
      cwd: "C:\\Users\\laconic_24\\Desktop\\property-management-frontend\\apps\\admin-host",
      script: "cmd.exe",
      args: "/c yarn serve -s dist -l 7006",
      interpreter: "none",
    },

    {
      name: "customer-app",
      cwd: "C:\\Users\\laconic_24\\Desktop\\property-management-frontend\\apps\\customer-app",
      script: "cmd.exe",
      args: "/c yarn serve -s dist -l 7007",
      interpreter: "none",
    },
  ],
};