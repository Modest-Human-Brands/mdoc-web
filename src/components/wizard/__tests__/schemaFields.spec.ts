import { mount, flushPromises } from '@vue/test-utils'
import { Form } from 'notform'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vite-plus/test'
import { defineComponent, h } from 'vue'

import type { TemplateDetail } from '@/api'
import invoiceFixture from '@/test/fixtures/invoice.json'
import { useWizardStore } from '@/stores/wizard'

import SchemaFields from '../SchemaFields.vue'

const invoice = invoiceFixture as unknown as TemplateDetail

function mountFields() {
  const wizard = useWizardStore()
  wizard.selectTemplate('invoice')
  wizard.applyTemplate(invoice)
  const Host = defineComponent({
    setup: () => () =>
      h(
        Form,
        { form: wizard.form },
        { default: () => h(SchemaFields, { schema: wizard.schema! }) },
      ),
  })
  return { wizard, wrapper: mount(Host, { attachTo: document.body }) }
}

describe('SchemaFields with notform', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('writes typed values into the form', async () => {
    const { wizard, wrapper } = mountFields()
    const name = wrapper.find<HTMLInputElement>('input[type="text"]')
    await name.setValue('Chai Theory Pvt Ltd')
    expect(JSON.stringify(wizard.values)).toContain('Chai Theory Pvt Ltd')
    wrapper.unmount()
  })

  it('shows an error on a required field after validating', async () => {
    const { wizard, wrapper } = mountFields()
    wizard.submitAttempted = true
    const checked = await wizard.form.validate()
    await flushPromises()
    expect(checked.issues?.length).toBeGreaterThan(0)
    expect(wrapper.find('[aria-invalid="true"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('adds and removes an item of a list', async () => {
    const { wizard, wrapper } = mountFields()
    const deliverables = () =>
      (wizard.values as { project: { deliverables: unknown[] } }).project.deliverables.length
    const button = (pattern: RegExp) =>
      wrapper.findAll('button').find((b) => pattern.test(b.text()))
    expect(deliverables()).toBe(1)
    expect(button(/^Remove deliverable/i)).toBeUndefined()

    await button(/^Add deliverable/i)!.trigger('click')
    await flushPromises()
    expect(deliverables()).toBe(2)

    await button(/^Remove deliverable/i)!.trigger('click')
    await flushPromises()
    expect(deliverables()).toBe(1)
    expect(button(/^Remove deliverable/i)).toBeUndefined()
    wrapper.unmount()
  })
})