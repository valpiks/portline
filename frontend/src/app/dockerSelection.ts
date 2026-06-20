import { client } from '../../wailsjs/go/models'

export type DockerSourceFilter = 'all' | 'published' | 'exposed' | 'traefik' | 'not-added'

export const uniqueDockerCandidates = (candidates: client.DockerServiceCandidate[]) => {
  const seen = new Set<string>()

  return candidates.filter((candidate) => {
    if (seen.has(candidate.id)) {
      return false
    }
    seen.add(candidate.id)
    return true
  })
}

export const getDockerWebPortPriority = (candidate: client.DockerServiceCandidate) => {
  if (candidate.containerPort === 80 || candidate.remotePort === 80) {
    return 0
  }
  if (candidate.containerPort === 443 || candidate.remotePort === 443) {
    return 1
  }
  return 2
}

export const getDefaultSelectedDockerCandidateIds = (candidates: client.DockerServiceCandidate[]) => {
  const safeCandidates = candidates.filter((candidate) => !candidate.alreadyExists && candidate.riskLevel !== 'advanced')
  const selectedByWebContainer = new Map<string, client.DockerServiceCandidate>()
  const selectedIds = new Set<string>()

  for (const candidate of safeCandidates) {
    if (candidate.type !== 'http' && candidate.type !== 's3') {
      selectedIds.add(candidate.id)
      continue
    }

    const containerKey = candidate.composeProject && candidate.composeService
      ? `${candidate.composeProject}:${candidate.composeService}:${candidate.type}`
      : `${candidate.containerId}:${candidate.type}`
    const current = selectedByWebContainer.get(containerKey)
    if (!current || getDockerWebPortPriority(candidate) < getDockerWebPortPriority(current)) {
      selectedByWebContainer.set(containerKey, candidate)
    }
  }

  for (const candidate of selectedByWebContainer.values()) {
    selectedIds.add(candidate.id)
  }

  return Array.from(selectedIds)
}
