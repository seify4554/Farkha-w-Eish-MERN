function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const port = Number(process.env.PORT || 5000);

module.exports = {
  port,
  mongoUri: requiredEnv("MONGO_URI"),
  jwtSecret: requiredEnv("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  dnsServers: String(process.env.DNS_SERVERS || "8.8.8.8,8.8.4.4")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
};
