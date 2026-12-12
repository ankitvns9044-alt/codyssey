import { campus } from '../config/campus'
import { CampusTrees } from './CampusTrees'

export function CampusLandscape() {
  return (
    <group name="Gardens and northern skyline">
      {campus.ridge.map(({ position, dimensions, rotationY }, index) => {
        const h = dimensions[1] * 0.68
        return (
          <mesh
            key={position[0]}
            position={[position[0], position[1] + h / 2 - 1.2, position[2]]}
            scale={[dimensions[0] * 1.15, h, dimensions[2] * 1.15]}
            rotation={[0.04, rotationY, index % 2 ? -0.05 : 0.05]}
          >
            <cylinderGeometry args={[0.36, 1.08, 1, 7]} />
            <meshStandardMaterial color={index % 2 ? '#527576' : '#62868a'} roughness={1} flatShading />
          </mesh>
        )
      })}
      {campus.gardens.map(({ id, position, width, depth }) => {
        const gravel = id === 'dojo-garden'
        return (
          <mesh key={id} name={id} position={[position[0], 0.043, position[2]]}
            rotation={[-Math.PI / 2, 0, gravel ? 0.1 : 0.36]} scale={[width / 2, depth / 2, 1]} receiveShadow>
            <circleGeometry args={[1, gravel ? 10 : 12]} />
            <meshStandardMaterial color={gravel ? '#b6ab8c' : '#426756'} roughness={1} />
          </mesh>
        )
      })}
      {campus.expansion.map(({ id, position, width, depth }) => (
        <mesh key={id} name={id} position={[position[0], 0.032, position[2]]}
          rotation-x={-Math.PI / 2} scale={[width / 2, depth / 2, 1]} receiveShadow>
          <circleGeometry args={[1, 12]} />
          <meshStandardMaterial color="#56755e" roughness={1} />
        </mesh>
      ))}
      <CampusTrees />
    </group>
  )
}
