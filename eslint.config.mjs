import { FlatCompat } from '@eslint/eslintrc'
import path from 'node:path'

const compat = new FlatCompat({
  baseDirectory: path.resolve('.'),
})

export default [
  {
    ignores: ['**/node_modules/**', '.next/**', 'out/**'],
  },
  ...compat.extends('next/core-web-vitals'),
]




