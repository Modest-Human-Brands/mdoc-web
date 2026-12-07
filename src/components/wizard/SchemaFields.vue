<script setup lang="ts">
import { ArrayField, Field } from 'notform'
import { computed } from 'vue'

import type { JsonSchema } from '@/api'
import DecorPicker from '@/components/wizard/DecorPicker.vue'
import UiAddButton from '@/components/ui/UiAddButton.vue'
import ClientPicker from '@/components/wizard/ClientPicker.vue'
import QuotationPicker from '@/components/wizard/QuotationPicker.vue'
import UiSegmentedControl from '@/components/ui/UiSegmentedControl.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiTextField from '@/components/ui/UiTextField.vue'
import TermsPicker from '@/components/wizard/TermsPicker.vue'
import { fieldIcon } from '@/components/wizard/fieldIcon'
import {
  emptyValue,
  getPath,
  isNumeric,
  isObjectSchema,
  labelFromPath,
  orderedProperties,
  singularLabel,
} from '@/domain/schema'
import { isQuotationField, type QuotationReference } from '@/domain/quotation'
import { isTermsSchema } from '@/domain/terms'
import { findClient } from '@/composables/useClients'
import { coveredKeys } from '@/domain/clients'
import { useWizardStore } from '@/stores/wizard'

defineOptions({ name: 'SchemaFields' })

const props = defineProps<{
  schema: JsonSchema
  path?: (string | number)[]
  hidden?: string[]
}>()

const wizard = useWizardStore()
const base = computed(() => props.path ?? [])

type Block =
  | { kind: 'fields'; entries: [string, JsonSchema][] }
  | { kind: 'section'; key: string; schema: JsonSchema }
  | { kind: 'array'; key: string; schema: JsonSchema }
  | { kind: 'terms'; key: string; schema: JsonSchema }

const blocks = computed<Block[]>(() => {
  const result: Block[] = []
  for (const [key, child] of orderedProperties(props.schema)) {
    if (props.hidden?.includes(key)) continue
    if (isTermsSchema(child)) result.push({ kind: 'terms', key, schema: child })
    else if (isObjectSchema(child)) result.push({ kind: 'section', key, schema: child })
    else if (child.type === 'array') result.push({ kind: 'array', key, schema: child })
    else {
      const last = result[result.length - 1]
      if (last?.kind === 'fields') last.entries.push([key, child])
      else result.push({ kind: 'fields', entries: [[key, child]] })
    }
  }
  return result
})

const dotted = (path: (string | number)[]) => path.join('.')

// Template paths come from the schema at run time, so they can't be checked against the form's types.
const fieldFor = (path: (string | number)[]) => wizard.form.field(dotted(path) as never)
const arrayFieldFor = (path: (string | number)[]) => wizard.form.arrayField(dotted(path) as never)

function valueAt(path: (string | number)[]): unknown {
  return getPath(wizard.values, path)
}

function text(path: (string | number)[]): string {
  const value = valueAt(path)
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function isRequired(key: string, schema: JsonSchema = props.schema): boolean {
  return (
    base.value.some((segment) => typeof segment === 'number') ||
    (schema.required?.includes(key) ?? false)
  )
}

function label(key: string, child: JsonSchema): string {
  return child.title ?? labelFromPath(key)
}

function optionLabel(value: string | number): string {
  const s = String(value)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function inputType(key: string, child: JsonSchema): 'text' | 'email' | 'tel' | 'date' | 'time' {
  if (child.format === 'email') return 'email'
  if (child.format === 'date') return 'date'
  if (child.format === 'time' || /time$/i.test(key)) return 'time'
  if (/phone|whatsapp/i.test(key)) return 'tel'
  return 'text'
}

function isLongText(key: string, child: JsonSchema): boolean {
  return key === 'content' || key === 'terms' || (key === 'description' && child['x-column'] === 2)
}

function rowsFor(key: string): number {
  return key === 'content' || key === 'terms' ? 24 : 6
}

const booleanOptions = (child: JsonSchema) =>
  /percent/i.test(child.title ?? '')
    ? [
        { value: 'true', label: '%' },
        { value: 'false', label: 'Flat ₹' },
      ]
    : [
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
      ]

const SEGMENTED_MAX_OPTIONS = 3
const SEGMENTED_MAX_CHARS = 24

function preferSelect(options: readonly (string | number)[]): boolean {
  const chars = options.reduce<number>((sum, option) => sum + optionLabel(option).length, 0)
  return options.length > SEGMENTED_MAX_OPTIONS || chars > SEGMENTED_MAX_CHARS
}

function set(path: (string | number)[], value: unknown) {
  wizard.setValue(path, value)
  if (typeof value === 'boolean') wizard.flushPreview()
}

function blur(events: { onBlur: () => void }, path: (string | number)[]) {
  if (wizard.submitAttempted || text(path) !== '') events.onBlur()
}

function messageFor(errors: { message: string }[], path: (string | number)[]): string | undefined {
  return errors[0]?.message ?? wizard.externalErrors[dotted(path)]
}

function isRecipient(key: string, schema: JsonSchema): boolean {
  return base.value.length === 0 && key === 'recipient' && Boolean(schema.properties?.name)
}

function hiddenFor(key: string, schema: JsonSchema): string[] {
  if (!isRecipient(key, schema)) return []
  return coveredKeys(findClient(wizard.clientId), Object.keys(schema.properties ?? {}))
}

function pickQuotation(reference: QuotationReference) {
  if (reference.date) set([...base.value, 'quoteDate'], reference.date)
  wizard.flushPreview()
}

function clearQuotation() {
  set([...base.value, 'quoteDate'], '')
  wizard.flushPreview()
}

function noun(schema: JsonSchema, key: string): string {
  return singularLabel(schema.title ?? key)
}
</script>

<template>
  <div class="flex flex-col gap-3.5">
    <template
      v-for="block in blocks"
      :key="block.kind === 'fields' ? block.entries[0]?.[0] : block.key"
    >
      <div v-if="block.kind === 'fields'" class="flex flex-col">
        <template v-for="[key, child] in block.entries" :key="key">
          <Field v-slot="{ field: { errors, events } }" :field="fieldFor([...base, key])">
            <QuotationPicker
              v-if="isQuotationField(wizard.templateId, [...base, key])"
              :model-value="text([...base, key])"
              :error="messageFor(errors, [...base, key])"
              @update:model-value="
                (v) => {
                  set([...base, key], v ?? '')
                  events.onChange()
                }
              "
              @picked="pickQuotation"
              @cleared="clearQuotation"
            />
            <DecorPicker
              v-else-if="child['x-widget']"
              :model-value="text([...base, key])"
              :label="label(key, child)"
              :widget="child['x-widget']"
              :decor-slot="child['x-decor-slot']"
              :hint="isRequired(key) ? undefined : 'optional'"
              :error="messageFor(errors, [...base, key])"
              @update:model-value="(v) => set([...base, key], v)"
            />
            <UiSelect
              v-else-if="child.enum && preferSelect(child.enum)"
              :model-value="text([...base, key])"
              :label="label(key, child)"
              :options="child.enum.map(String)"
              :icon="fieldIcon([...base, key], child)"
              @update:model-value="
                (v) => {
                  set([...base, key], v)
                  events.onChange()
                  wizard.flushPreview()
                }
              "
            />
            <UiSegmentedControl
              v-else-if="child.enum"
              :model-value="text([...base, key])"
              :label="label(key, child)"
              :options="child.enum.map((v) => ({ value: String(v), label: optionLabel(v) }))"
              :icon="fieldIcon([...base, key], child)"
              @update:model-value="
                (v) => {
                  set([...base, key], v)
                  events.onChange()
                  wizard.flushPreview()
                }
              "
            />
            <UiSegmentedControl
              v-else-if="child.type === 'boolean'"
              :model-value="String(valueAt([...base, key]) === true)"
              :label="label(key, child)"
              :options="booleanOptions(child)"
              :icon="fieldIcon([...base, key], child)"
              @update:model-value="(v) => set([...base, key], v === 'true')"
            />
            <UiTextField
              v-else
              :model-value="text([...base, key])"
              :label="label(key, child)"
              :hint="isRequired(key) ? undefined : 'optional'"
              :type="inputType(key, child)"
              :numeric="isNumeric(child)"
              :multiline="isLongText(key, child)"
              :rows="rowsFor(key)"
              :readonly="wizard.isAutoLocked(dotted([...base, key]))"
              :suffix="wizard.isAutoLocked(dotted([...base, key])) ? 'Auto' : undefined"
              :error="messageFor(errors, [...base, key])"
              :icon="fieldIcon([...base, key], child)"
              @update:model-value="(v) => set([...base, key], v ?? '')"
              @focusout="blur(events, [...base, key])"
              @change="events.onChange"
              @input="events.onInput"
            />
          </Field>
        </template>
      </div>

      <section v-else-if="block.kind === 'section'" class="flex flex-col gap-3">
        <h3 class="text-xs text-light-400">
          {{ block.schema['x-section'] ?? block.schema.title ?? labelFromPath(block.key) }}
        </h3>
        <ClientPicker
          v-if="isRecipient(block.key, block.schema)"
          :keys="Object.keys(block.schema.properties ?? {})"
        />
        <SchemaFields
          :schema="block.schema"
          :path="[...base, block.key]"
          :hidden="hiddenFor(block.key, block.schema)"
        />
      </section>

      <section v-else-if="block.kind === 'terms'" class="flex flex-col gap-3">
        <h3 class="text-xs text-light-400">
          {{ block.schema['x-section'] ?? block.schema.title ?? labelFromPath(block.key) }}
        </h3>
        <Field v-slot="{ field: { errors } }" :field="fieldFor([...base, block.key])">
          <TermsPicker
            :schema="block.schema"
            :model-value="valueAt([...base, block.key])"
            :error="messageFor(errors, [...base, block.key])"
            @update:model-value="
              (v) => {
                set([...base, block.key], v)
                wizard.flushPreview()
              }
            "
          />
        </Field>
      </section>

      <ArrayField
        v-else
        v-slot="{ arrayField: { items, append, remove, errors: listErrors } }"
        :array-field="arrayFieldFor([...base, block.key])"
      >
        <section class="flex flex-col gap-3">
          <h3 class="text-xs text-light-400">
            {{ block.schema['x-section'] ?? block.schema.title ?? labelFromPath(block.key) }}
          </h3>

          <template v-for="item in items" :key="item.id">
            <div
              v-if="block.schema.items && isObjectSchema(block.schema.items)"
              class="flex flex-col gap-3"
            >
              <SchemaFields :schema="block.schema.items" :path="[...base, block.key, item.index]" />
              <button
                v-if="items.length > 1"
                type="button"
                class="self-start text-xs font-semi-bold text-light-400 hover:text-white"
                @click="remove(item.index)"
              >
                Remove {{ noun(block.schema, block.key).toLowerCase() }} {{ item.index + 1 }}
              </button>
            </div>
            <Field v-else v-slot="{ field: { errors, events } }" :field="item">
              <div class="flex items-end gap-2">
                <UiTextField
                  class="flex-1"
                  :icon="fieldIcon([...base, block.key], {})"
                  :model-value="text([...base, block.key, item.index])"
                  :label="`${noun(block.schema, block.key)} ${item.index + 1}`"
                  :hint="isRequired(block.key) ? undefined : 'optional'"
                  :error="messageFor(errors, [...base, block.key, item.index])"
                  @update:model-value="(v) => set([...base, block.key, item.index], v ?? '')"
                  @focusout="blur(events, [...base, block.key, item.index])"
                  @change="events.onChange"
                  @input="events.onInput"
                />
                <button
                  v-if="items.length > 1"
                  type="button"
                  class="pb-2.5 text-xs font-semi-bold text-light-400 hover:text-white"
                  :aria-label="`Remove ${noun(block.schema, block.key).toLowerCase()} ${item.index + 1}`"
                  @click="remove(item.index)"
                >
                  Remove
                </button>
              </div>
            </Field>
          </template>

          <p v-if="listErrors[0]" class="text-xs text-alert-400" role="alert">
            {{ listErrors[0].message }}
          </p>

          <UiAddButton @click="append(block.schema.items ? emptyValue(block.schema.items) : '')">
            Add {{ noun(block.schema, block.key).toLowerCase() }}
          </UiAddButton>
        </section>
      </ArrayField>
    </template>
  </div>
</template>