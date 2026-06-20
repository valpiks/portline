export const serviceTypes = ['http', 's3', 'postgres', 'mysql', 'mongodb', 'redis', 'tcp']

export const serviceTypeLabels: Record<string, string> = {
  http: 'HTTP',
  s3: 'S3',
  postgres: 'PostgreSQL',
  mysql: 'MySQL',
  mongodb: 'MongoDB',
  redis: 'Redis',
  tcp: 'TCP',
}

export const dockerSourceLabels: Record<string, string> = {
  published: 'Published',
  exposed: 'Exposed',
  traefik: 'Traefik',
}

export const dockerRiskLabels: Record<string, string> = {
  safe: 'Safe',
  advanced: 'Advanced',
}

const dockerSourceLabelByLanguage: Record<string, Record<string, string>> = {
  en: {
    published: 'Published',
    exposed: 'Exposed',
    traefik: 'Traefik',
  },
  ru: {
    published: 'Опубликован',
    exposed: 'Внутренний',
    traefik: 'Traefik',
  },
}

const dockerRiskLabelByLanguage: Record<string, Record<string, string>> = {
  en: {
    safe: 'Safe',
    advanced: 'Advanced',
  },
  ru: {
    safe: 'Безопасно',
    advanced: 'Расширенный',
  },
}

const dockerConfidenceLabelByLanguage: Record<string, Record<string, string>> = {
  en: {
    high: 'high',
    medium: 'medium',
    low: 'low',
  },
  ru: {
    high: 'высокая',
    medium: 'средняя',
    low: 'низкая',
  },
}

const dockerReasonLabelByLanguage: Record<string, Record<string, string>> = {
  en: {
    'image/name/env contains postgres': 'image/name/env contains postgres',
    'image/name/env contains mysql/mariadb': 'image/name/env contains mysql/mariadb',
    'image/name/env contains mongo': 'image/name/env contains mongo',
    'image/name/env contains redis': 'image/name/env contains redis',
    'image/name/env contains minio': 'image/name/env contains minio',
    'container port 5432': 'container port 5432',
    'container port 3306': 'container port 3306',
    'container port 27017': 'container port 27017',
    'container port 6379': 'container port 6379',
    'common web port': 'common web port',
    'published web port': 'published web port',
    'traefik http label': 'traefik http label',
    'traefik service port label': 'traefik service port label',
    'unknown service type': 'unknown service type',
  },
  ru: {
    'image/name/env contains postgres': 'образ, имя или env указывают на PostgreSQL',
    'image/name/env contains mysql/mariadb': 'образ, имя или env указывают на MySQL/MariaDB',
    'image/name/env contains mongo': 'образ, имя или env указывают на MongoDB',
    'image/name/env contains redis': 'образ, имя или env указывают на Redis',
    'image/name/env contains minio': 'образ, имя или env указывают на MinIO',
    'container port 5432': 'порт контейнера 5432',
    'container port 3306': 'порт контейнера 3306',
    'container port 27017': 'порт контейнера 27017',
    'container port 6379': 'порт контейнера 6379',
    'common web port': 'типичный web-порт',
    'published web port': 'опубликованный web-порт',
    'traefik http label': 'HTTP label Traefik',
    'traefik service port label': 'порт сервиса из Traefik label',
    'unknown service type': 'тип сервиса не определен',
  },
}

export const getDockerSourceLabel = (source: string, language: 'en' | 'ru') =>
  dockerSourceLabelByLanguage[language]?.[source] ?? dockerSourceLabels[source] ?? source

export const getDockerRiskLabel = (risk: string, language: 'en' | 'ru') =>
  dockerRiskLabelByLanguage[language]?.[risk] ?? dockerRiskLabels[risk] ?? risk

export const getDockerConfidenceLabel = (confidence: string, language: 'en' | 'ru') =>
  dockerConfidenceLabelByLanguage[language]?.[confidence] ?? confidence

export const getDockerReasonLabel = (reason: string, language: 'en' | 'ru') =>
  dockerReasonLabelByLanguage[language]?.[reason] ?? reason
