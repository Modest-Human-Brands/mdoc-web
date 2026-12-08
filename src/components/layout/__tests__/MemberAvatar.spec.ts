import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vite-plus/test'

import MemberAvatar from '../MemberAvatar.vue'

describe('MemberAvatar', () => {
  it('shows the initials of the first two words, with the full name for assistive tech', () => {
    const badge = mount(MemberAvatar, { props: { name: '  sarah   connor  ' } }).get('[role="img"]')
    expect(badge.text()).toBe('SC')
    expect(badge.attributes('aria-label')).toBe('  sarah   connor  ')
    expect(badge.attributes('title')).toBe('  sarah   connor  ')
    expect(badge.classes()).toContain('rounded-full')
  })

  it('keeps one initial for a single name and two for a longer one', () => {
    expect(mount(MemberAvatar, { props: { name: 'Sarah' } }).text()).toBe('S')
    expect(mount(MemberAvatar, { props: { name: 'Sarah Jeanette Connor' } }).text()).toBe('SJ')
  })

  it('renders nothing while the name is unknown', () => {
    for (const name of [undefined, null, '', '   ']) {
      expect(mount(MemberAvatar, { props: { name } }).find('[role="img"]').exists()).toBe(false)
    }
  })
})