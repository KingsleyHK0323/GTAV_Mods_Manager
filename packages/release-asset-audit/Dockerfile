# OpenAI-Codex_Release & DevOps Manager
# The protected publication workflow supplies a reviewed node:24-alpine digest.
ARG NODE_IMAGE
FROM ${NODE_IMAGE}
LABEL org.opencontainers.image.source="https://github.com/KingsleyHK0323/GTAV_Mods_Manager"
LABEL org.opencontainers.image.description="Offline GTAV Mods Manager release asset verifier"
LABEL org.opencontainers.image.licenses="PolyForm-Noncommercial-1.0.0"
WORKDIR /opt/gtavmm-release-assets
COPY package.json LICENSE README.md ./
COPY bin/gtavmm-release-assets.mjs ./bin/
COPY lib/release-assets.mjs ./lib/
USER node
ENTRYPOINT ["node", "/opt/gtavmm-release-assets/bin/gtavmm-release-assets.mjs"]
