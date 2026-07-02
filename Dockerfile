# Base image ships with Playwright + all browser deps pre-installed — saves ~4 min per build.
FROM mcr.microsoft.com/playwright:v1.49.0-jammy

WORKDIR /app

# Copy manifests first to leverage Docker layer cache for deps.
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

# App source
COPY tsconfig.json playwright.config.ts ./
COPY src/ ./src/
COPY tests/ ./tests/
COPY scripts/ ./scripts/

# Non-root — Playwright's image ships with `pwuser`
USER pwuser

# Env keys are expected via `docker run --env-file .env`
CMD ["npm", "test"]
