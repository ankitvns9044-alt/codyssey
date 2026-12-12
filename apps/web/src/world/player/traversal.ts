import { campus } from '../config/campus'
import { trees, arrivalLanterns, plazaSignposts, plazaBenches } from '../config/landscape'
import type { Point3 } from '../config/types'
import { bridgeDeckHeight } from '../terrain/routeProfile'
import { terrainHeightAt } from '../terrain/terrainProfile'
import { playerConfig } from './gameplayPhysics'

const clearance = playerConfig.radius
const smallObstacles: readonly Point3[] = [...arrivalLanterns, ...plazaSignposts.map(({ at }) => at), [-5.7, 0, 35.5]]
const npcObstacles: readonly Point3[] = [campus.spawn.guide, campus.spawn.mentor]

export function walkableHeight(x: number, z: number): number | undefined {
  if (Math.abs(x) > campus.dimensions.width / 2 - clearance ||
      Math.abs(z) > campus.dimensions.depth / 2 - clearance) return
  const { plaza, gate } = campus
  const plazaDistance = Math.hypot(x, z)
  if (plazaDistance < plaza.coreRadius + clearance) return
  if (Math.abs(z - gate.position[2]) < 0.75 + clearance &&
      Math.abs(Math.abs(x) - (gate.opening / 2 + 0.48)) < 0.75 + clearance) return
  if (trees.some(([tx, tz, height]) => Math.hypot(x - tx, z - tz) < clearance + height * 0.07)) return
  if (smallObstacles
    .some(([px, , pz]) => Math.hypot(x - px, z - pz) < clearance + 0.25)) return
  if (npcObstacles
    .some(([px, , pz]) => Math.hypot(x - px, z - pz) < clearance + 0.45)) return
  // Knowledge Plaza artificial waterfall fountain at [0, -7.2]
  if (Math.abs(x) < 1.95 + clearance && Math.abs(z - (-7.1)) < 0.95 + clearance) return
  if (plazaBenches.some(({ at: [px, , pz], rotationY }) => {
    const dx = x - px
    const dz = z - pz
    return Math.abs(dx * Math.cos(rotationY) - dz * Math.sin(rotationY)) < 1.45 + clearance &&
      Math.abs(dx * Math.sin(rotationY) + dz * Math.cos(rotationY)) < 0.35 + clearance
  })) return

  for (const ridge of campus.ridge) {
    const dx = x - ridge.position[0]
    const dz = z - ridge.position[2]
    const sin = Math.sin(ridge.rotationY)
    const cos = Math.cos(ridge.rotationY)
    const localX = dx * cos - dz * sin
    const localZ = dx * sin + dz * cos
    if (Math.abs(localX) < ridge.dimensions[0] / 2 + clearance &&
        Math.abs(localZ) < ridge.dimensions[2] / 2 + clearance) return
  }

  for (const bridge of Object.values(campus.bridges)) {
    const localX = x - bridge.center[0]
    const localZ = z - bridge.center[2]
    if (Math.abs(localZ) > bridge.length / 2 || Math.abs(localX) > bridge.width / 2) continue
    if (Math.abs(localX) > bridge.width / 2 - clearance) return
    return bridgeDeckHeight(bridge, localZ) + 0.085
  }

  for (const district of campus.districts) {
    const dx = x - district.position[0]
    const dz = z - district.position[2]
    const sin = Math.sin(district.rotationY)
    const cos = Math.cos(district.rotationY)
    const localX = dx * cos - dz * sin
    const localZ = dx * sin + dz * cos
    const [width, , depth] = district.dimensions
    const facadeMargin = 0.25
    if (district.id === 'practice' && Math.hypot(localX - 3.65, localZ - (depth / 2 + 0.8)) < clearance + 0.55) return
    if (district.id === 'teach' && Math.hypot(localX + 4.1, localZ - (depth / 2 + 1.7)) < clearance + 0.45) return
    const run = Math.hypot(district.interaction.center[0] - district.entrance[0],
      district.interaction.center[2] - district.entrance[2])
    const onApproach = Math.abs(localX) < 1.6 && localZ >= depth / 2 + facadeMargin + clearance && localZ < depth / 2 + run
    if (onApproach) {
      return district.entrance[1] * (1 - (localZ - depth / 2) / run) + 0.083
    }
    if (Math.abs(localX) < width / 2 + facadeMargin + clearance &&
        Math.abs(localZ) < depth / 2 + facadeMargin + clearance) return
  }

  const height = terrainHeightAt(x, z)
  if (height < -0.17) return
  return plazaDistance < plaza.radius ? plaza.rise : Math.max(0.055, height)
}

export function walkStep(position: Point3, dx: number, dz: number, heightAt = walkableHeight): Point3 {
  const [x, y, z] = position
  const candidateX = heightAt(x + dx, z) === undefined ? x : x + dx
  const candidateZ = heightAt(candidateX, z + dz) === undefined ? z : z + dz
  return [candidateX, heightAt(candidateX, candidateZ) ?? y, candidateZ]
}
