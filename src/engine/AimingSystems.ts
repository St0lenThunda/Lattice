import { type Point, BALL_RADIUS } from './LatticeEngine'

/**
 * Defines the contract for any Aiming System overlay.
 * This allows us to plug in Diamond, Fractional, CTE, etc.
 */
export interface AimingSystem {
  id: string
  name: string
  description: string
  color: string
  calculate: (cue: Point, target: Point, spin: number) => SystemResult
}

export interface SystemPath {
  points: Point[]
  dashed?: boolean
  opacity?: number
}

export interface SystemResult {
  paths: SystemPath[]
  ghostBall?: Point
  annotations?: { text: string; position: Point }[]
}

/**
 * The Standard Diamond (Corner-5) System
 */
export const DiamondSystem: AimingSystem = {
  id: 'diamond-system',
  name: 'Diamond System',
  description: 'Geometry based on rail-to-rail reflections.',
  color: '#34d399',
  calculate: (cue, target, spin) => {
    // Re-using the logic from LatticeEngine
    // Note: In a real refactor, we'd move the actual math here
    return {
      paths: [
        { points: [cue, { x: 50, y: 50 }, target], dashed: true }
      ]
    }
  }
}

/**
 * Fractional Ball Aiming System
 * Visualizes the overlap percentage required.
 */
export const FractionalSystem: AimingSystem = {
  id: 'fractional-system',
  name: 'Fractional Ball',
  description: 'Aim based on object ball overlap (1/2, 1/4, etc).',
  color: '#22d3ee',
  calculate: (cue, target) => {
    return {
      paths: [
        { points: [cue, target], opacity: 0.5 }
      ]
    }
  }
}

/**
 * Registry of all available systems
 */
export const AIMING_SYSTEMS: AimingSystem[] = [
  DiamondSystem,
  FractionalSystem
]
