FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    AQUASIGHT_PYTHON=/opt/aquasight-venv/bin/python

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv \
    && rm -rf /var/lib/apt/lists/*

RUN python3 -m venv /opt/aquasight-venv

COPY package*.json ./
RUN npm ci

COPY requirements.txt ./
RUN /opt/aquasight-venv/bin/python -m pip install --no-cache-dir -r requirements.txt

COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
