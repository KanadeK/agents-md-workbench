import { describe, expect, it } from 'vitest'

import { generateAgentsMarkdown } from '../../lib/agents/composer'
import { getTemplate, templateIds, templates } from './index'

describe('built-in templates', () => {
  it('ships exactly eight distinct bilingual templates', () => {
    expect(templates).toHaveLength(8)
    expect(new Set(templateIds).size).toBe(8)
    for (const template of templates) {
      expect(template.name.en).toBeTruthy()
      expect(template.name['zh-CN']).toBeTruthy()
      expect(template.variants.en.language).toBe('en')
      expect(template.variants['zh-CN'].language).toBe('zh-CN')
      expect(generateAgentsMarkdown(template.variants.en)).toContain('##')
      expect(generateAgentsMarkdown(template.variants['zh-CN'])).toMatch(/## [\u3400-\u9fff]/u)
    }
  })

  it('returns a defensive copy of a requested variant', () => {
    const first = getTemplate('react-vite', 'en')
    first.projectName = 'Changed locally'

    expect(getTemplate('react-vite', 'en').projectName).toBe('React Vite App')
    expect(first.techStack).toContain('React')
  })

  it('contains commands appropriate to every specialized stack', () => {
    expect(getTemplate('node-typescript', 'en').testCommand).toBe('npm test')
    expect(getTemplate('python', 'en').testCommand).toContain('pytest')
    expect(getTemplate('go', 'en').testCommand).toBe('go test ./...')
    expect(getTemplate('rust', 'en').testCommand).toContain('cargo test')
    expect(getTemplate('godot', 'en').devCommand).toContain('godot')
    expect(getTemplate('monorepo', 'en').packageManager).toBe('pnpm')
  })

  it('rejects unknown template identifiers instead of silently falling back', () => {
    expect(() => getTemplate('unknown' as never, 'en')).toThrow('Unknown template')
  })
})
