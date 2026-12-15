'use client'

/**
 * Sanity Studio (the owner's admin panel), mounted at /studio.
 */

import { visionTool } from '@sanity/vision'
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'

import { apiVersion, dataset, projectId } from './sanity/env'
import { schema } from './sanity/schemaTypes'
import { structure } from './sanity/structure'
import { CancelOrderAction } from './sanity/actions/cancelOrder'

const SINGLETONS = new Set(['siteSettings'])

export default defineConfig({
  basePath: '/studio',
  title: 'BeJeweled Admin',
  projectId,
  dataset,
  schema: {
    ...schema,
    // Orders are only created by the website; settings is a single document.
    templates: (templates) => templates.filter(({ schemaType }) => !['order', 'stockAlert', 'customer'].includes(schemaType) && !SINGLETONS.has(schemaType)),
  },
  document: {
    actions: (prev, { schemaType }) => {
      if (SINGLETONS.has(schemaType)) {
        return prev.filter(({ action }) => action && ['publish', 'discardChanges', 'restore'].includes(action))
      }
      if (schemaType === 'order') {
        const allowed = prev.filter(({ action }) => action && ['publish', 'discardChanges'].includes(action))
        return [...allowed, CancelOrderAction]
      }
      return prev
    },
  },
  plugins: [structureTool({ structure }), visionTool({ defaultApiVersion: apiVersion })],
})
