// Explicit Vercel Function entry point for the Express API.
// The long-running server still starts normally through `npm start` because
// server.js only calls app.listen() when it is executed directly.
module.exports = require("../server");
