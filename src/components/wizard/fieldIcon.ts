import IconCalendar from '~icons/lucide/calendar'
import IconClock from '~icons/lucide/clock'
import IconFolder from '~icons/lucide/folder'
import IconGlobe from '~icons/lucide/globe'
import IconHash from '~icons/lucide/hash'
import IconMoney from '~icons/lucide/indian-rupee'
import IconMail from '~icons/lucide/mail'
import IconMapPin from '~icons/lucide/map-pin'
import IconPhone from '~icons/lucide/phone'
import IconTag from '~icons/lucide/tag'
import IconText from '~icons/lucide/text'
import IconUser from '~icons/lucide/user'
import type { Component } from 'vue'

import { fieldIconName, type FieldIcon } from '@/domain/fieldIcons'

const ICONS: Record<FieldIcon, Component> = {
  calendar: IconCalendar,
  clock: IconClock,
  folder: IconFolder,
  globe: IconGlobe,
  hash: IconHash,
  mail: IconMail,
  'map-pin': IconMapPin,
  money: IconMoney,
  phone: IconPhone,
  tag: IconTag,
  text: IconText,
  user: IconUser,
}

export function fieldIcon(...args: Parameters<typeof fieldIconName>): Component {
  return ICONS[fieldIconName(...args)]
}