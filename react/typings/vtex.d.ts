declare module 'vtex.order-items/OrderItems' {
  export function useOrderItems(): {
    addItems: (
      items: Array<Record<string, unknown>>,
      opciones?: Record<string, unknown>
    ) => Promise<boolean>
  }
}

declare module 'vtex.styleguide' {
  import { Context } from 'react'

  export const ToastContext: Context<{
    showToast: (opciones: {
      message: string
      action?: { label: string; href?: string; onClick?: () => void }
      duration?: number
    }) => void
  }>
}

declare module 'vtex.pixel-manager' {
  export function usePixel(): { push: (evento: Record<string, unknown>) => void }
}

declare module '*.graphql' {
  import { DocumentNode } from 'graphql'

  const value: DocumentNode
  export default value
}

declare module '*.css' {
  const styles: Record<string, string>
  export default styles
}
