import { describe, expect, it } from 'vitest'
import { bboxToPercentStyle, displayRectToRoi, pct } from './geometry.js'

describe('displayRectToRoi', () => {
  it('scales a drawn rectangle to natural pixels', () => {
    expect(displayRectToRoi({ x0: 10, y0: 20, x1: 60, y1: 70 }, 320, 240, 640, 480))
      .toEqual({ x: 20, y: 40, width: 100, height: 100 })
  })
  it('handles reverse drags and clamps to the image', () => {
    expect(displayRectToRoi({ x0: 330, y0: 250, x1: 300, y1: 200 }, 320, 240, 640, 480))
      .toEqual({ x: 600, y: 400, width: 40, height: 80 })
  })
})

describe('bboxToPercentStyle', () => {
  it('converts normalised boxes', () => {
    expect(bboxToPercentStyle([0.1, 0.2, 0.5, 0.6])).toEqual({ left: '10.000%', top: '20.000%', width: '40.000%', height: '40.000%' })
  })
})

it('formats percentages', () => { expect(pct(0.9134)).toBe('91.3%'); expect(pct(null)).toBe('-') })
